// Solo Last Ride Out 2 branch. As in the donor, no calls, fork or light
// counters are sent in a room snapshot. Keep exactly one per solo run.
import {collectCall,cornerLight} from './sourceCollect.js';
import {powerSite} from './power.js';
import {inReach,landed,canSweep} from './windfalls.js';
const runs=new WeakMap(),poses=new WeakMap();
const d2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const at=(a,b)=>{a[0]=b.x;a[1]=b.z;a.y=b.y;return a;};
const feet=a=>({x:a[0],y:a.y,z:a[1]});
const active=(w,nav)=>nav?.solo&&w?.powerOn&&w.lastCall?.stage==='done'&&(nav.map===2||nav.map===5)&&
 w.players.length===1&&(w.phase==='playing'||w.phase==='break');
const finale=w=>w.firstLight?.stage&&!['preview','idle','won'].includes(w.firstLight.stage);
const lights={2:[[60,-2],[58,-2],[60,-4]],5:[[20,-51],[20,-47],[18,-49]]};
function allocate(w,nav,p,site){
 const east={},west={},receiver=at([],site),center=[0,0],lamp={p:center,center};
 const q={complete:true},g={world:east,quest:q,runStats:{},actors:[],p:[0,0],nav:{}};
 const r={seed:w.seed,id:p.id,east,west,receiver,lamp,nav,g,frame:w.frame,cues:[],cueAt:0};
 function cue(c,n){if(r.cueAt!==g.time){r.cueAt=g.time;r.cues.length=0;}if(r.cues.length<4)r.cues.push([c,n]);}
 const sound=r.sound={post:cue,lantern:(c,n)=>cue('lit',n)};
 g.lights=cornerLight(g,east,sound,lamp);
 q.calls=collectCall(g,west,east,receiver,sound);
 g.nav.open=(x,z)=>{
  const y=nav.floor(x,g.p.y,z,true);
  return y!=null&&Math.abs(y-g.p.y)<=.46&&!nav.inPool?.({x,y,z});
 };
 g.nav.visible=(a,b)=>{
  const A=feet(a),B=feet(b);
  if(B.y==null)B.y=nav.floor(B.x,A.y,B.z,true);
  return B.y!=null&&Math.abs(A.y-B.y)<1.85&&nav.clear(A,B);
 };
 g.H=(x,z)=>nav.floor(x,g.p.y,z,true);
 runs.set(nav,r);return r;
}
function sync(w,nav,p,site){
 if(!active(w,nav)||!p||p.away||p.flightOwner||p!==w.players[0]&&p.id!==w.players[0].id)return null;
 let r=runs.get(nav);
 if(!r||r.seed!==w.seed||r.id!==p.id||r.frame>w.frame){
  if(!site)return null;
  r=allocate(w,nav,p,site);
 }
 const g=r.g;
 r.frame=w.frame;r.available=!!site;
 if(site){at(r.receiver,site);r.site=site;}
 r.home=powerSite(nav,w);
 at(g.p,p);
 g.time=w.time;g.state=w.phase==='playing'?'wave':'break';g.wave=w.wave;
 g.points=p.points;g.health=p.hp;g.shield=Math.max(0,(p.guardUntil||0)-w.time);
 g.breakTime=w.nextWave-w.time;
 g.ride=!!(p.gear?.edgeMaskHi||p.gear?.post||p.bloomTicks||nav.inPool?.(p));
 g.cycle=p.gear?.cycle;g.melee=p.gear?.knife;
 g.rainCheck=w.rain;g.downTime=p.hp>0?0:1;
 g.quest.firstLight=!!finale(w);g.quest.objective=g.quest.firstLight?{firstLight:true}:null;
 g.world=r.home&&d2(p,r.site)>=d2(p,r.home)?r.west:r.east;
 return r;
}
function refreshActors(g,w){
 g.actors.length=0;
 for(const e of w.enemies){
  if(e.hp<=0||e.dead||e.falling||Math.abs(e.y-g.p.y)>1.85)continue;
  let a=poses.get(e);
  if(!a){a={body:e,p:[]};poses.set(e,a);}
  at(a.p,e);a.entry=e.action>=10;a.boss=e.kind===6;a.kind=e.kind===2?'heavy':'';
  a.repulse=!!(e.vx||e.vz);a.frozenUntil=e.iceTicks?g.time+e.iceTicks*.05:0;
  g.actors.push(a);
 }
}
function refreshLamp(r,w,p){
 const {g,nav}=r,l=g.lights.corner;
 if(r.lit&&!l?.active)return;
 const last=r.checked;
 if(!last||last.rev!==nav.grid?.revision||w.frame-last.frame>=20){
  r.checked={rev:nav.grid?.revision,frame:w.frame};r.corner=null;
  for(const [x,z] of lights[nav.map]){
   const a={x,y:r.site.y,z};
   if(nav.onFloor(a)&&nav.connected(r.site,a)){r.corner=a;at(r.lamp.center,a);break;}
  }
 }
 if(!r.corner||!l)return;
 const near=d2(p,r.corner)<=144&&Math.abs(p.y-r.corner.y)<=1.9;
 if(!near&&!l.active&&!r.near)return;
 r.near=near;
 if(near||l.active)refreshActors(g,w);else g.actors.length=0;
 const riding=g.ride;
 if(!near)g.ride=true;
 g.lights.update();g.ride=riding;
 if(g.lights.corner?.owned)r.lit=true;
 for(const a of g.actors)if(a.frozenUntil>w.time+.05*(a.body.iceTicks||0)+1e-6){
  a.body.iceTicks=2;a.body.windup=0;
 }
}
export function collectTarget(w,p,nav,site){
 if(w.wave<12||!site||!active(w,nav))return false;
 const r=sync(w,nav,p,site);
 return !!r?.g.quest.calls.target();
}
export function buyCalls(w,p,nav,site){
 if(!site||!active(w,nav)||w.wave<12)return false;
 const r=sync(w,nav,p,site),g=r?.g,t=g?.quest.calls.target();
 // A round can change between the displayed quote and the next use edge.
 if(r?.shown&&w.frame-r.shown.frame<=4&&r.shown.price!==300*Math.min(w.wave,40))return false;
 if(!t||!t.use())return false;
 p.points=g.points;
 // Existing tokens predate the purchase and are ineligible.
 r.skip=w.pickups.find(d=>d.kind>=4);
 return true;
}
function goldRunning(r,w,d,kind){
 if(kind!==9)return true;
 // Outbreak's gold Nuke clock waits for a target at the *gold* site.
 // Keep a plain point for the sight ray, just like a survivor's feet.
 const site=d.fork||d,origin=r.goldSite??={};
 origin.x=site.p[0];origin.y=site.y;origin.z=site.p[1];
 return canSweep(w,origin,r.nav);
}
function updateDrop(r,w,nav){
 const {g}=r,c=g.quest.calls;
 const a=w.pickups.find(a=>a.kind>=4&&a.until>w.time);
 if(r.drop&&(!a||a.id!==r.idOfDrop||a.until!==r.expires)){
  c.answer(r.drop,false);r.drop=null;
 }
 if(!a||!c.left||r.skip&&a.id===r.skip.id&&a.until===r.skip.until)return;
 if(!r.drop){
  // Original west and east are distinct maps. The two service districts
  // meet halfway between the actual breaker and the surviving receiver.
  const previous=g.world;
  g.world=r.home&&d2(a,r.home)<=d2(a,r.site)?r.west:r.east;
  if(g.world===r.east&&!c.localLeft){r.skip=a;g.world=previous;return;}
  const d={p:at([],a),y:a.y};
  if(c.left===1)refreshActors(g,w);
  c.ring(d);g.world=previous;
  if(!d.call)return;
  a.lift=null;r.drop=d;r.idOfDrop=a.id;r.expires=a.until;
 }
 const d=r.drop;
 at(d.p,a);d.y=a.y;
 if(d.fork){
  const [x,z]=d.fork.p,y=nav.floor(x,d.fork.y,z,true);
  if(y==null||Math.abs(y-d.fork.y)>.46||nav.inPool?.({x,y,z})){
   delete d.fork;
   if(d.gold>0)d.call.shield=14;
  }
 }
 if(d.gold>0&&w.phase==='playing'&&landed(w,a)&&goldRunning(r,w,d,a.kind)){
  const before=d.gold;
  d.gold=Math.max(0,(Math.round(before*20)-1)/20);
  if(!d.gold)d.call.shield=8;
  else if(d.gold<=2&&Math.ceil(before)>Math.ceil(d.gold))r.sound.post('tick',Math.ceil(d.gold));
 }
 a.call=d.call;a.fork=d.fork;a.gold=d.gold;a.window=d.window;
}
export function tickCollect(w,nav,site){
 if(!active(w,nav))return;
 const p=w.players[0],r=sync(w,nav,p,site);
 if(!r||r.ticked===w.frame)return;
 r.ticked=w.frame;const g=r.g;
 g.noticeTime=Math.max(0,(g.noticeTime||0)-.05);
 if(!g.noticeTime)g.notice='';
 if(!r.home||!site)r.corner=null;
 else refreshLamp(r,w,p);
 g.quest.calls.update();
 if(g.quest.calls.left||r.drop)updateDrop(r,w,nav);
}
// Point the existing pickup logic at exactly one landing. The source
// distinguishes the two by object identity. Keep the parent id and timer.
export function claimSite(w,p,a,nav){
 if(!a.call||!a.fork||!active(w,nav))return a;
 const [x,z]=a.fork.p;
 // A gold landing on the other side of a rail must never swallow a
 // reachable ordinary catch. Both choices use the same physical reach.
 const fork={x,y:a.fork.y,z};
 return inReach(p,fork,nav)?{...a,...fork}:a;
}
export function claimCall(w,p,a,nav,site=a){
 const r=runs.get(nav);
 if(!active(w,nav)||!r?.drop||r.drop.call!==a.call||r.seed!==w.seed||r.id!==p.id)return;
 const d=r.drop;
 if(site!==a&&d.fork&&d.gold>0)d.call.shield=14;
 r.g.shield=Math.max(0,(p.guardUntil||0)-w.time);
 r.g.time=w.time;
 r.g.quest.calls.answer(d,true);
 p.guardUntil=Math.max(p.guardUntil||0,Math.fround(w.time+r.g.shield));
 r.drop=null;
}
export function collectState(w,nav){
 const r=nav&&runs.get(nav);
 if(!r||!active(w,nav)||r.seed!==w.seed||r.id!==w.players[0].id||r.frame>w.frame)return null;
 return r;
}
