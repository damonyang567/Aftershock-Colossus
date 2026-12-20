// A site is a hint, never spawn permission. The room writer checks the
// current ship/town, including a newly opened wall, before admitting a slot.
import {shotNumber} from '../games/shifts.js';
import {passage} from './wayfinding.js';
import {entrySites} from './entrySites.js';
import {gateStops} from './gardenCollision.js';
import {bedRay} from '../solid/cover.js';
import {transparent} from '../solid/matter.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>({x:p.x,y:p.y,z:p.z});
const active=p=>!p.away&&!p.flightOwner;
const hard=h=>h&&!h.dynamic&&!transparent(h.mat)&&h.mat!==14;
// Glass and moving scraps cannot conceal a spawn. If the first surface
// is a window, the reverse ray must still find a fixed opaque wall.
function blocked(nav,p,y,x,h,z){
 const dx=x-p.x,dy=h-y,dz=z-p.z,d=Math.hypot(dx,dy,dz);
 if(d<.01)return false;
 const front=nav.trace(p.x,y,p.z,dx,dy,dz,d);
 if(!front)return false;
 if(hard(front))return true;
 return !!hard(nav.trace(x,h,z,-dx,-dy,-dz,d));
}
export function concealed(nav,s,players,kind){
 return silhouette(nav,s,players,kind,false);
}
function silhouette(nav,s,players,kind,upperChecked){
 if(!nav.trace)return false;
 const scale=kind===6?1.39:kind===2?1.31:kind===4?1.06:1;
 const wide=.37*scale,high=1.92*scale;
 for(const p of players){
  if(!active(p))continue;
  const d=flat(s,p);
  if(d<.35)return false;
  const u=(s.z-p.z)*wide/d,v=(p.x-s.x)*wide/d;
  for(let i=0;i<(p.hp>0?2:1);i++){
   const y=p.y+(p.hp<=0?.62:i?.925:1.65);
   const full=i||!upperChecked;
   if(full&&(!blocked(nav,p,y,s.x,s.y+1.04,s.z)||!blocked(nav,p,y,s.x,s.y+high,s.z))||
      !blocked(nav,p,y,s.x,s.y+.12,s.z))return false;
   for(const sign of [-1,1]){
    const x=s.x+sign*u,z=s.z+sign*v;
    if(full&&!blocked(nav,p,y,x,s.y+1.45*scale,z)||!blocked(nav,p,y,x,s.y+.53,z))return false;
   }
  }
 }
 return true;
}
// An authored doorway that was exposed on the last arrival is likely to
// be exposed again. Remember only WHICH view to test first. Every ray
// still goes through the live walls, boards, glass and swinging gates.
// A host transfer loses the hint without changing any decisions.
const witnesses=new WeakMap();
function covered(nav,s,p,scale,k){
 const y=p.y+(p.hp<=0?.62:1.65);
 if(k<2)return blocked(nav,p,y,s.x,s.y+(k?1.92*scale:1.04),s.z);
 const d=flat(s,p);
 if(d<.35)return false;
 const sign=k===2?1:-1,wide=.37*scale;
 const x=s.x+sign*((s.z-p.z)*wide/d),z=s.z+sign*((p.x-s.x)*wide/d);
 return blocked(nav,p,y,x,s.y+1.45*scale,z);
}
function screened(nav,s,players,kind){
 if(players.length<2)return concealed(nav,s,players,kind);
 const scale=kind===6?1.39:kind===2?1.31:kind===4?1.06:1;
 const hint=witnesses.get(s);
 if(hint!==undefined){
  const p=players[hint>>2];
  if(p&&active(p)&&!covered(nav,s,p,scale,hint&3))return false;
 }
 // A single exposed chest, head or shoulder rules out the room. Try
 // these across the crew before the rest of any one survivor's samples.
 for(let k=0;k<4;k++)for(let j=0;j<players.length;j++){
  const p=players[j],key=j<<2|k;
  if(key!==hint&&active(p)&&!covered(nav,s,p,scale,k)){
   witnesses.set(s,key);return false;
  }
 }
 return silhouette(nav,s,players,kind,true);
}
function roomIntact(nav,s){
 let count=0;
 for(const a of s.cover){
  const hit=nav.grid.ray(a.x,a.y,a.z,0,1,0,.01,false);
  if(hit&&!transparent(hit.m)&&++count>=s.need)return true;
 }
 return false;
}
function free(w,s,r,ignore){
 for(const p of w.players)if(active(p)&&dist(s,p)<r)return false;
 for(const e of w.enemies)if(e!==ignore&&e.hp>0&&dist(s,e)<1.3)return false;
 return true;
}
function ground(nav,p){
 if(nav.inPool?.(p))return nav.poolGuard?.(p,p,0);
 let y=nav.floor(p.x,p.y,p.z);
 if(y===null&&nav.toeHold){const q=nav.toeHold(p);if(q)return q;}
 if(y===null){
  const hit=nav.trace(p.x,p.y+.08,p.z,0,-1,0,1.55);
  if(hit&&hit.ny>.5)y=nav.floor(p.x,hit.y,p.z);
 }
 return y==null?null:{x:p.x,y,z:p.z};
}
function leg(nav,a,b){
 // A clear eye ray can clip a window jamb at shoulder height. Test the
 // same body sweep as walking before admitting a concealed route. Only
 // the specific window currently being vaulted is exempt from this test.
 if(gateStops(nav,a.x,a.y,a.z,b.x,b.y,b.z))return false;
 if(flat(a,b)<.025)return Math.abs(a.y-b.y)<.09;
 return nav.connected(a,b)&&(!nav.clearLoose||nav.clearLoose(a.x,a.y+.35,a.z,b.x,b.y+.35,b.z,1.46));
}
function crossing(nav,s,to){
 let a=s;
 const path=[];
 for(const b of s.route){
  const y=nav.floor(b.x,b.y,b.z);
  if(y==null||Math.abs(y-b.y)>.14||!leg(nav,a,b))return;
  path.push(a=b);
  // A new breach can shorten the old route. Walk through it only when
  // the whole body and both feet fit all the way to the street.
  if(leg(nav,a,to))return path;
 }
}
// Board admissions originate in an authored, intact enclosure. Its own
// movable timbers cannot certify concealment. Validate every observer,
// both feet, the whole escape lane and at most one authored exit corner.
export function boardPassage(w,nav,p,site,kind){
 const s=site.room,a=site.rear,b=site.landing,to=ground(nav,p);
 if(!to||!roomIntact(nav,s)||!free(w,a,5.5)||!free(w,b,1.75)||
    !concealed(nav,a,w.players,kind))return;
 const rear=nav.floor(a.x,a.y,a.z,true),front=nav.floor(b.x,b.y,b.z,true);
 if(rear==null||front==null||Math.abs(rear-a.y)>.18||Math.abs(front-b.y)>.18)return;
 const end={...b,y:front},start={...a,y:rear};
 if(!leg(nav,start,end))return;
 if(leg(nav,end,to))return {...start,board:site,route:[end],rise:false};
 for(let i=0;i<s.route.length;i++){
  const v=s.route[i];
  if((v.x-site.x)*site.n[0]+(v.z-site.z)*site.n[1]<.28)continue;
  const floor=nav.floor(v.x,v.y,v.z);
  if(floor!=null&&Math.abs(floor-v.y)<.15&&leg(nav,end,v)&&leg(nav,v,to))
   return {...start,board:site,route:[end,v],rise:false};
 }
}
function remember(nav,at,to){
 if(!nav.rememberApproach)return at;
 let a=at;const path=[];
 for(const b of at.route){
  const n=Math.max(1,Math.ceil(flat(a,b)/.48));
  for(let j=1;j<=n;j++)path.push({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n});
  a=b;
 }
 if(path.length)nav.rememberApproach(at,to,path.reverse());
 return at;
}
// A horizontal ray sees the surviving section of a wall. Work sideways
// on its real face, then inspect the entire body-width passage through
// the opening. A head-sized hole is never treated as a walkable breach.
function doorway(nav,s,to){
 if(Math.abs(s.y-to.y)>.55)return;
 const dx=s.x-to.x,dz=s.z-to.z,length=Math.hypot(dx,dz);
 const wall=nav.trace(to.x,to.y+1.05,to.z,dx,0,dz,length);
 if(!hard(wall)||Math.abs(wall.ny)>.5)return;
 const u=wall.nx,v=wall.nz;
 for(const shift of [.75,-.75,1.55,-1.55,2.45,-2.45,3.6,-3.6,5,-5]){
  const x=wall.x+v*shift,z=wall.z-u*shift;
  const y=nav.floor(x,to.y,z);
  if(y===null||Math.abs(y-to.y)>.34)continue;
  const a={x:x-u*.7,y,z:z-v*.7},b={x:x+u*.7,y,z:z+v*.7};
  a.y=nav.floor(a.x,y,a.z);b.y=nav.floor(b.x,y,b.z);
  if(a.y===null||b.y===null||nav.inPool?.(a)||nav.inPool?.(b))continue;
  if(leg(nav,a,b)&&leg(nav,s,a)&&leg(nav,b,to))return [a,b];
 }
}
// Search a changed building even when none of the original exits survive.
// Require a roof, a solid facade, a hidden silhouette and a connected floor.
// A truck or a post by itself can never qualify as a building.
function freshRoom(w,nav,p,to,seed,bias,kind,stand,ignore){
 const start=bias?Math.atan2(bias.z-p.z,bias.x-p.x):(seed>>>0)/4294967296*6.28;
 const min=stand?8:5.5;
 let probes=0;
 for(let i=0;i<12&&probes<4;i++){
  const angle=start+i*2.399963,u=Math.cos(angle),v=Math.sin(angle);
  const wall=nav.trace(to.x,to.y+1.2,to.z,u,0,v,26);
  if(!hard(wall)||Math.abs(wall.ny)>.5||wall.distance<min-1.2)continue;
  const x=wall.x-1.65*wall.nx,z=wall.z-1.65*wall.nz;
  const y=nav.floor(x,to.y,z,true);
  if(y==null||Math.abs(y-to.y)>.35)continue;
  const s={x,y,z};
  if(nav.inPool?.(s)||!free(w,s,min,ignore))continue;
  const roof=nav.grid.ray(x,y+1.86,z,0,1,0,5.8,false);
  if(!roof||transparent(roof.m)||!concealed(nav,s,w.players,kind))continue;
  probes++;
  const route=doorway(nav,s,to);
  if(route)return remember(nav,{...s,group:'Live interior',route,rise:false},to);
 }
}
// Prefer the edge of a fresh collapse so zombies visibly haul themselves
// up out of fallen rubble/debris piles with dust puffs and flying chunks.
function debris(w,nav,to,seed,stand,ignore){
 const min=stand?8:5.5;
 if(nav.deposits?.last?.length&&nav.deposits.piles){
  // First sample recent collapsed rubble mounds directly so newly downed
  // buildings immediately spawn crawling zombies out of the debris pile.
  const recent=nav.deposits.last;
  const stride=recent.length>=3?3*Math.max(1,Math.floor(recent.length/(3*24))):3;
  for(let k=recent.length-3,tried=0;k>=0&&tried<12;k-=stride){
   const a=recent[k],h=recent[k+1];
   if((h>>>16)-(h&65535)<40)continue;
   const mx=((a&1023)-511.5)*.25,mz=((a>>>10&1023)-703.5)*.25;
   if(!Number.isFinite(mx)||!Number.isFinite(mz))continue;
   tried++;
   const d=Math.hypot(mx-to.x,mz-to.z);
   if(d<min||d>28)continue;
   const ang=Math.atan2(to.z-mz,to.x-mx)+((seed>>>tried)&1?.45:-.45);
   const x=mx+Math.cos(ang)*1.1,z=mz+Math.sin(ang)*1.1;
   const y=nav.floor(x,to.y,z,true),b={x,y,z};
   if(y!=null&&Math.abs(y-to.y)<=2.4&&free(w,b,min,ignore)&&!nav.inPool?.(b)&&leg(nav,b,to))return b;
  }
  for(let i=0;i<10;i++){
   const a=(seed>>>0)/4294967296*6.283185307+i*2.399963;
   const u=Math.cos(a),v=Math.sin(a);
   const hit=bedRay(nav.deposits,to.x,to.y+.075,to.z,u,0,v,24,.85);
   if(!hit||hit.d<min+.8)continue;
   const x=to.x+(hit.d-.75)*u,z=to.z+(hit.d-.75)*v;
   const y=nav.floor(x,to.y,z,true),b={x,y,z};
   if(y!=null&&free(w,b,min,ignore)&&!nav.inPool?.(b)&&leg(nav,b,to))return b;
  }
 }
 const pile=nav.ship?.()?.hits;
 if(!pile?.length)return;
 for(let j=pile.length-1;j>=Math.max(0,pile.length-16);j--){
  const h=pile[j],d=flat(h,to);
  if(d<min||d>25||Math.abs(h.y-to.y)>2.4)continue;
  const a=Math.atan2(to.z-h.z,to.x-h.x);
  for(const turn of [0,.9,-.9]){
   const r=.75+Math.min(2,h.r||0);
   const x=h.x+r*Math.cos(a+turn),z=h.z+r*Math.sin(a+turn);
   const y=nav.floor(x,to.y,z,true),b={x,y,z};
   if(y!=null&&free(w,b,min,ignore)&&!nav.inPool?.(b)&&leg(nav,b,to))return b;
  }
 }
}
function built(w,nav,p,to,seed,bias,kind,stand,ignore,views){
 const candidates=[],min=stand?8:5.5,max=stand?31:ignore?18:nav.map===5&&to.y>=43&&to.y<=45?46:38;
 const desired=ignore?10:bias?Math.min(27,flat(p,bias)):15;
 const spread=seed>>>0;
 const sites=entrySites(nav.map);
 for(let i=0;i<sites.length;i++){
  const s=sites[i];
  if(Math.abs(s.y-to.y)>(stand?.75:nav.map===5?5.25:1.38))continue;
  const d=flat(s,to);
  if(d<min||d>max||ignore&&dist(s,ignore)<5||!free(w,s,min,ignore))continue;
  const random=((Math.imul(spread^i,2654435761)>>>0)/4294967296);
  const score=Math.abs(s.y-to.y)*3+Math.abs(d-desired)*.72+(bias?flat(s,bias)*.35:0)+random*4+(s.interior?0:18);
  candidates.push({s,score,index:i});
 }
 candidates.sort((a,b)=>a.score-b.score);
 let alternative=null;
 for(const {s,index} of candidates){
  if(views&&views[index]===1)continue;
  // Every authored crossing ends in a leg that must itself pass clear().
  // Reject a sealed exit with one waist ray before testing 14 silhouette
  // rays per survivor. Keep the first hidden interior for a fresh doorway.
  if((alternative||!s.interior)&&nav.clear&&!s.route.some(b=>flat(b,to)<.025||nav.clear(b,to)))continue;
  const y=nav.floor(s.x,s.y,s.z,true);
  if(y==null||Math.abs(y-s.y)>.08||nav.inPool?.(s)||!roomIntact(nav,s))continue;
  // Do not treat the direction of a camera as cover. A guest can
  // rotate or receive a delayed snapshot after the writer has moved.
  if(!views||views[index]!==2){
   const hidden=screened(nav,s,w.players,kind);
   if(views)views[index]=hidden?2:1;
   if(!hidden)continue;
  }
  const route=crossing(nav,s,to);
  if(!route){if(!alternative&&s.interior)alternative=s;continue;}
  const at={x:s.x,y,z:s.z,group:s.group,route,rise:false,exit:-1-index*16-(route.length-1)*4};
  return remember(nav,at,to);
 }
 if(alternative){
  const route=doorway(nav,alternative,to);
  if(route)return remember(nav,{...point(alternative),group:alternative.group,route,rise:false},to);
 }
 return freshRoom(w,nav,p,to,seed,bias,kind,stand,ignore);
}
function bubble(w,nav,p,to,seed,stand,ignore){
 if(!to)return;
 const min=stand?8:w.stranded&&w.time-w.stranded>.8?3.4:5.5;
 for(let j=0;j<20;j++){
  const a=(seed>>>0)/4294967296*6.283185307+j*2.399963;
  const r=Math.max(min+.25,10.3-(j>>2)*1.7);
  const x=to.x+Math.cos(a)*r,z=to.z+Math.sin(a)*r;
  const y=nav.floor(x,to.y,z,true),b={x,y,z};
  if(y===null||nav.inPool?.(b)||!free(w,b,min,ignore)||!leg(nav,b,to))continue;
  return b;
 }
}
export function entry(w,nav,p,alive,seed,proposal,kind,stand=false,ignore){
 // Tests and the legacy flat arena provide no structural query.
 if(!nav.grid?.ray||!nav.trace||!nav.floor||!nav.connected)return proposal;
 const to=ground(nav,p);
 // Two searches for the same arrival share a single observer snapshot.
 // Crossing and floor checks still depend on the destination.
 const views=!stand&&alive.length>1?new Uint8Array(entrySites(nav.map).length):null;
 if(to){
  // When buildings have been shot down into rubble, proactively interleave
  // rubble crawl-outs (~50%) so zombies visibly emerge from fallen debris
  // piles alongside intact building doorways and shattered windows.
  const hasRubble=!!(nav.deposits?.last?.length&&nav.deposits.piles||nav.ship?.()?.hits?.length);
  if(hasRubble&&((seed>>>0)&3)<2){
   const rubbleAt=debris(w,nav,to,seed,stand,ignore);
   if(rubbleAt){
    const floor=nav.floor(rubbleAt.x,rubbleAt.y,rubbleAt.z,true);
    if(floor!=null&&Math.abs(floor-rubbleAt.y)<=.08&&!nav.inPool?.(rubbleAt)&&free(w,rubbleAt,stand?8:5.45,ignore)){
     rubbleAt.rise=true;rubbleAt.ship=nav.map===5;rubbleAt.group='rubble';
     return rubbleAt;
    }
   }
  }
  const at=built(w,nav,p,to,seed,proposal,kind,stand,ignore,views);
  if(at)return at;
 }
 // A second survivor in a different building may still have a genuine
 // exit. Check one before opening a crawl, never rescan the same group.
 if(!stand&&alive.length>1){
  for(let i=0;i<alive.length;i++){
   const q=alive[(i+(seed>>>0))%alive.length];
   if(q===p||q.hp<=0||!active(q)||flat(q,p)<9&&Math.abs(q.y-p.y)<2)continue;
   const end=ground(nav,q);
   if(!end)continue;
   const alt=built(w,nav,q,end,seed,null,kind,false,ignore,views);
   if(alt)return alt;
   break;
  }
 }
 // Ordinary radial search is a verified return walk, never permission
 // to pop a standing body into an open view. Keep its route identity.
 let at=to&&debris(w,nav,to,seed,stand,ignore)||proposal;
 if(at){
  const floor=nav.floor(at.x,at.y,at.z,true);
  if(floor==null||Math.abs(floor-at.y)>.08||nav.inPool?.(at)||!free(w,at,stand?8:5.45,ignore))at=null;
 }
 if(!at)at=bubble(w,nav,p,to,seed,stand,ignore);
 if(at){at.rise=true;at.ship=nav.map===5;at.group='rubble';}
 return at;
}

// A room transfer discards the pathfinder's object cache. Keep the
// authored exit and its next corner on the actor until they reach the
// street. The unused argument below zero is exact in snapshots. It
// belongs to ordinary walkers only while no special action is active.
export function exitAim(nav,e){
 if(e.action||!(e.actionArg<0))return;
 const code=-1-e.actionArg,s=entrySites(nav.map)[code>>4];
 let i=code&3;
 const end=(code>>2&3)+1;
 if(s)while(i<end){
  const b=s.route[i],a=i?s.route[i-1]:s;
  if(!b||!a)break;
  if(flat(e,b)<.035){
   i++;e.actionArg--;nav.routes?.delete(e);continue;
  }
  // Never steer a thrown body or an actor on another deck back to a
  // former room. The ordinary pathfinder handles an invalidated exit.
  const x=b.x-a.x,z=b.z-a.z;
  const u=Math.max(0,Math.min(1,((e.x-a.x)*x+(e.z-a.z)*z)/(x*x+z*z||1)));
  if(Math.hypot(e.x-a.x-x*u,e.z-a.z-z*u)>1.05||
     Math.abs(e.y-a.y-(b.y-a.y)*u)>1.1||e.stuck>1.05)break;
  return b;
 }
 e.actionArg=0;
}

// A stair guide is only a sequence of walk targets. It never changes
// feet directly. If the path was cut, ordinary navigation and the same
// physical escape checks below still own every step.
const stairs=new WeakMap(),stalls=new WeakMap();
export function stairAim(w,nav,e,p){
 // A switchback can project onto the wrong flight when feet are
 // separated by a few treads. The local walker can solve that turn.
 const height=Math.abs(p.y-e.y);
 const transfer=flat(p,e)>28&&(p.y<40||e.y<40);
 if(height<2.4&&!transfer||height<7.5&&flat(p,e)<6)return;
 let a=stairs.get(e);
 if(!a||a.id!==p.id||w.frame>=a.until){
  const path=passage(e,p,nav.map,transfer);
  a={id:p.id,path,until:w.frame+100};stairs.set(e,a);
 }
 const route=a.path;
 if(!route)return;
 while(route.at<route.line.length){
  const target=route.line[route.at];
  const gap=flat(e,target);
  if(gap<.1&&Math.abs(e.y-target.y)<.45||dist(e,target)<.14){route.at++;continue;}
  // Complete the current flight before turning through the rail.
  // Projected paths can cut a narrow landing by a fraction of a metre.
  if(gap<2.6&&a.turn!==route.at){
   a.turn=route.at;
   if(!leg(nav,e,target)){
    const options=[[e.x,target.z],[target.x,e.z]];
    for(const [x,z] of options){
     const y=nav.floor(x,target.y,z);
     if(y==null)continue;
     const turn={x,y,z};
     if(flat(e,turn)>.1&&flat(target,turn)>.1&&leg(nav,e,turn)&&leg(nav,turn,target)){
      route.line.splice(route.at,0,turn);
      return turn;
     }
    }
   }
  }
  return target;
 }
}
// One physical punch per room every quarter second. Five paired rows fit
// a standing body's width and height. Every punch goes through the same
// confirmed material and live wall journal as hits from the player's gun.
const lastBreak=new WeakMap();
function breakOut(w,nav,e,p,t,strike){
 if(!strike||!nav.trace||w.frame-(lastBreak.get(w)||-50)<5)return;
 const d=flat(e,p);
 if(d<.02||Math.abs(e.y-p.y)>2.4)return;
 const dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
 for(let j=0;j<10;j++){
  const k=t.swipe++%10,off=k%2?-.16:.16;
  const ox=e.x+dz*off,oy=e.y+.195+Math.floor(k/2)*.401,oz=e.z-dx*off;
  const h=nav.trace(ox,oy,oz,dx,0,dz,Math.min(1.72,d));
  if(!h||h.mat===1||h.dynamic||h.distance<=.01||Math.abs(h.ny)>.5)continue;
  e.attackAt=w.time;e.yaw=Math.fround(Math.atan2(-dx,-dz));lastBreak.set(w,w.frame);
  strike({tool:70,mat:3,owner:0,seed:shotNumber(w.seed^e.id,w.frame),ox,oy,oz,dx,dy:0,dz,x:h.x,y:h.y,z:h.z});
  return true;
 }
}
export function chipBarrier(w,nav,e,p,strike){
 const t=stalls.get(e);
 if(!t||e.action||w.frame-t.last>50||w.frame<t.next||!stationary(e,t)||e.falling||e.iceTicks)return;
 if(breakOut(w,nav,e,p,t,strike))t.next=w.frame+5;
}
function stationary(e,t){return dist(e,t)<.6;}
export function recoverEntry(w,nav,e,p,alive,strike){
 let t=stalls.get(e);
 if(!t||!stationary(e,t)||w.frame-t.last>100){
  t={...point(e),first:w.frame,last:w.frame,swipe:0,tries:0,next:w.frame};stalls.set(e,t);
 }
 t.last=w.frame;t.tries++;
 nav.routes?.delete(e);e.windup=0;
 if(nav.grid)chipBarrier(w,nav,e,p,strike);
 // Keep walking between attempts. The ordinary pathfinder retries after
 // any fresh breach, and a visible walker is always left in the world.
 const pinned=Math.round(e.stuck*20)>=56;
 const screened=!e.iceTicks&&!e.action&&e.falling!==1&&!e.vx&&!e.vy&&!e.vz&&
  nav.grid&&concealed(nav,e,w.players,e.kind);
 if(pinned&&screened){
  // Do not mistake a failed path retry for movement. The normal move,
  // attack and impulse paths reset this clock on an actual advance.
  e.stuck=(Math.round(e.stuck*20)+1)*.05;
  if(e.stuck<14)return;
 }else{
  e.best=999;e.stuck=0;e.progress=w.time;
  if(!screened||t.tries<4||w.frame-t.first<220)return;
 }
 if(!alive.some(q=>q.hp>0&&nav.supported(q)))return;
 if(pinned){
  const seed=shotNumber(w.seed^e.id,w.frame);
  if(!nav.spawn(p,seed,alive,w.enemies,null)&&!entry(w,nav,p,alive,seed,null,e.kind,false,e)){
   // A severed support too small for an entrance needs the existing
   // crew landing rescue. Never bury a walker with nowhere to return.
   if(!w.stranded&&w.enemies.every(a=>a.hp<=0||a.stuck>=14&&w.time-a.progress>14))w.stranded=w.time;
   return;
  }
 }
 // A severed, fully screened island has exhausted local paths. Only
 // begin the retreat while no survivor can see any part of the actor.
 e.action=11;e.actionAt=w.time;e.actionArg=nav.map===5?1:0;
}
function reverse(w,e){
 const left=Math.max(0,23-(w.frame-Math.round(e.actionAt*20)));
 e.action=10;e.actionAt=(w.frame-left)*.05;e.progress=w.time;
}
export function entryAction(w,nav,e,p,alive,index,entrance){
 if(e.action!==10&&e.action!==11&&e.action!==12)return false;
 const elapsed=w.frame-Math.round(e.actionAt*20);
 e.windup=e.stuck=0;e.progress=w.time;
 if(e.action===11&&(!concealed(nav,e,w.players,e.kind)||w.time-e.hitAt<1.15)){
  reverse(w,e);return true;
 }
 if(elapsed<(e.action===12?4:23))return true;
 if(e.action===10||e.action===12){
  if(e.action===10||!(e.actionArg<0))e.actionArg=0;
  else nav.routes?.delete(e);
  e.action=e.actionAt=0;e.best=999;return false;
 }
 // The on-screen survivor can never observe a walker being moved. Retire
 // the old identity only once a new, proven landing exists. Transfer all
 // damage, assists and progression without paying a kill or using a slot.
 // Hold the fully lowered pose until the writer can search. The sight
 // test above still runs every tick, including during ordinary arrivals.
 if(entrance?.searched)return true;
 if(entrance)entrance.searched=true;
 const seed=shotNumber(w.seed^e.id,w.frame);
 const lane=nav.spawn(p,seed,alive,w.enemies,null);
 const at=entry(w,nav,p,alive,seed,lane,e.kind,false,e);
 if(!at||dist(e,at)<2||w.deferred?.length){reverse(w,e);return true;}
 const next={...e,id:++w.serial,falling:0,vx:0,vy:0,vz:0,x:Math.fround(at.x),y:Math.fround(at.y),z:Math.fround(at.z),
  yaw:Math.fround(Math.atan2(at.x-p.x,at.z-p.z)),target:0,action:at.rise?10:12,actionAt:w.time,
  actionArg:at.exit||(at.rise&&nav.map===5?1:0),best:999,progress:w.time,stuck:0,windup:0};
 w.enemies[index]=next;
 nav.adoptApproach?.(at,next);
 return true;
}

// Once the squad is an entire compartment ahead, an unseen pursuer can
// run to catch up along the same floor. Never accelerate in front of a
// player, during an attack, after a hit or through a broken leg.
export function closeDistance(w,nav,e,d){
 const running=e.y<12&&w.players.some(p=>active(p)&&p.hp>0&&sprinting.get(p)>w.frame);
 // In short closed compartments, a final walker can follow the last
 // stair flight at a jog instead of shuffling into a blind corner.
 const below=e.y<0&&w.left===0&&d<14;
 const landing=below||e.y<12&&e.actionArg<0&&w.left===0&&d<14;
 const threshold=landing?3.5:running?7:19;
 if(d<threshold||!nav.grid||e.crawl||e.action||e.windup||e.falling||w.time-e.hitAt<(below?.5:1.6)||
    e.kind>1&&(!running&&!landing||e.kind===6))return e.speed;
 if(!concealed(nav,e,w.players,e.kind))return e.speed;
 if(below)return Math.max(e.speed,4.2);
 return Math.max(e.speed,Math.min(landing?4.95:6.55,e.speed+(d-threshold)*(landing?1.5:.65)));
}

// A player can descend several floors before a tail has even reached
// the first landing. A distant straight-line gap alone is not enough:
// require repeated, fully screened probes, no direct way between those
// levels and a route longer than one nearby encounter. Presentation
// still owns the complete retreat, with immediate reversal on sight.
const lagging=new WeakMap();
export function tailPressure(w,nav,alive){
 if(nav.map!==5||!nav.grid||w.left||!alive.length||!w.enemies.length||w.enemies.length>6||w.frame%4)return;
 let chosen=null,best=0;
 for(const e of w.enemies){
  if(e.hp<=0)continue;
  if(e.action===10||e.action===12)return;
  if(e.action===11)continue;
  let d=Infinity,goal;
  for(const p of alive){
   if(p.hp<=0||!active(p))continue;
   const gap=dist(e,p);
   if(gap<20&&nav.clear(p,e))return;
   if(gap<d){d=gap;goal=p;}
  }
  if(!goal||d<11||e.windup||e.action||e.falling||e.iceTicks||e.vx||e.vy||e.vz||
     w.time-e.hitAt<2||w.time-e.attackAt<(d>32&&e.stuck>1?.5:2)||!nav.supported(goal)||!nav.supported(e))continue;
  const levels=Math.abs(e.y-goal.y);
  if(levels<(d>25&&sprinting.get(goal)>w.frame?0:d>18?2.5:4.7)||!concealed(nav,e,w.players,e.kind)||leg(nav,e,goal))continue;
  let t=lagging.get(e);
  if(!t||t.id!==goal.id||w.frame-t.last>4){
   t={id:goal.id,first:w.frame,last:w.frame};lagging.set(e,t);continue;
  }
  t.last=w.frame;
  if(w.frame-t.first<8||d<=best)continue;
  const route=passage(e,goal,5,true);
  if(route&&route.length<16&&e.stuck<.25)continue;
  chosen=e;best=d;
 }
 if(!chosen)return;
 chosen.action=11;chosen.actionAt=w.time;chosen.actionArg=1;
 chosen.windup=0;chosen.stuck=0;chosen.progress=w.time;
}

// Track real on-foot retreat only. Looking, shooting or moving the camera
// in place is not enough. This disposable hint needs no checkpoint bytes.
const sprinting=new WeakMap();
export function sprint(w,p,h){
 const step=Math.hypot(h.x-p.x,h.z-p.z);
 if(step>.13&&step<1.2&&Math.abs(h.y-p.y)<.5)sprinting.set(p,w.frame+60);
}
export function pursuitRate(w,nav,alive,rate){
 if(nav.map!==5||alive.some(p=>p.y>=12)||w.enemies.length===0||w.enemies.length>6)return rate;
 if(!alive.some(p=>sprinting.get(p)>w.frame))return rate;
 for(const p of alive)for(const e of w.enemies)if(dist(e,p)<18)return rate;
 return Math.max(rate,2.5);
}
