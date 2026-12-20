// Outbreak — Last Light v3, skip.js and quest.js. Only the solo
// writer runs the paper folds. A checkpoint keeps the outcome, never
// the chase, a reference to a pickup, or a second copy of its reward.
import {paperDog} from './sourceSkip.js';
import {bellOpen,sheltered} from './carillon.js';
import {powerRequest} from './power.js';
const runs=new WeakMap(),packs=new WeakMap();
const solo=(w,nav)=>nav?.solo&&(nav.map===2||nav.map===5)&&w?.players?.length===1&&
 (w.phase==='playing'||w.phase==='break')&&!w.runStats?.coop&&!w.runStats?.demo&&!w.bot&&!w.benchmark;
const rush=(w,nav)=>nav.rushHour||w.rushHour||w.runStats?.rushHour;
const off=(w,p,nav)=>solo(w,nav)&&!w.powerOn&&!w.lastCall&&!w.skip?.knocked&&
 !w.skip?.joined&&p?.id===w.players[0].id&&!nav.awaitingStart&&!rush(w,nav);
export function offlineEdi(w,nav){
 return solo(w,nav)&&!w.powerOn&&!w.lastCall&&!rush(w,nav);
}
export function canKnock(w,nav){return off(w,w?.players?.[0],nav);}
export function knockReach(w,p,nav){
 return off(w,p,nav)&&p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&!p.gear?.cycle&&
  !p.gear?.post&&!p.gear?.edgeMaskHi&&!nav.inPool?.(p)&&!sheltered(nav,p);
}
// An answer to the powered call has no stamp. A knock uses the same
// phone, but includes a position and edge stamp in the spare panel byte.
export function knockTarget(a){
 if(!a)return 0;
 const x=Math.round(a.x*16),z=Math.round(a.z*16),y=Math.round(a.y*16);
 return 1+((Math.imul(x,193)^Math.imul(z,101)^y)>>>0)%253;
}
const record=w=>w.skip??={knocked:false,joined:false,used:-1,fetches:0};
function allocate(w,p,nav,a){
 const l=w.landing,dx=l.x-a.x,dz=l.z-a.z,s=Math.hypot(dx,dz)||1,u=dx/s,v=dz/s;
 // Source +X points down Booth Street. Rotate that street onto the intact
 // walk from the existing receiver to the spawn shops, metre for metre.
 const fromEdi=([x,z])=>[a.x+(x-5.5)*u-(z-7.5)*v,a.z+(x-5.5)*v+(z-7.5)*u];
 const east={portal:[l.x,l.z]},stats={rushHour:!!rush(w,nav),skip:{fetches:w.skip?.fetches||0}};
 // Play again replaces Navigation but keeps the device's stage grid.
 // Only the next bend survives that change, never a pose or an errand.
 const g={session:nav.grid||nav,world:east,fromEdi,runStats:stats,saved:w.skip,encounter:w,windfalls:{timers:{}},
  nav:{},quest:{},p:[p.x,p.z],noticeTime:0,level:a.y};
 const r={run:w,seed:w.seed,id:p.id,frame:w.frame,site:a,g,at:w.time,probes:0};
 // Open, visibility and the pose sample the same paws repeatedly. Share
 // exact coordinates only within one synchronous update. A deck plate
 // can move even without a new grid revision.
 const samples=[],roof={x:0,y:0,z:0};
 function point(x,z){
  for(let i=0;i<r.probes;i++){
   const q=samples[i];
   if(q.x===x&&q.z===z)return q;
  }
  const q=r.probes<5?(samples[r.probes++]??={}):{};
  q.x=x;q.y=nav.floor(x,g.level,z);q.z=z;
  return q;
 }
 const open=(x,z)=>{
  const q=point(x,z);
  return q.y!=null&&Math.abs(q.y-g.level)<=.33&&!nav.inPool?.(q);
 };
 g.H=(x,z)=>point(x,z).y;
 east.house={entered:{has:p=>{
  roof.x=p[0];roof.y=g.level;roof.z=p[1];
  return sheltered(nav,roof);
 }}};
 g.nav.open=(x,z)=>{
  if(!open(x,z))return false;
  // At full speed the next footfall is .675 m away. Check the middle
  // too, so a new deck cut can't be stepped across by the carried drop.
  const last=r.dog?.pose?.p;
  if(!last)return true;
  const d=(x-last[0])**2+(z-last[1])**2;
  return d>.46||d<.09||open((x+last[0])*.5,(z+last[1])*.5);
 };
 g.nav.visible=(a,b)=>{
  const A=point(...a),B=point(...b);
  // A player over the same XZ on a different deck isn't within paw reach.
  return A.y!=null&&B.y!=null&&(b!==g.p||Math.abs(B.y-w.players[0].y)<.75)&&bellOpen(nav,A,B);
 };
 if(w.lastCall?.stage==='tape')g.route=route=>{
  // Fit the whole chase once, when the tape starts. A wide bend can
  // be reachable but leave Skip on the wrong side of a rail for the
  // next turn. Retain the two rematches' opposite cuts at every width.
  let best=[];
  for(const width of [1,.5,.25,.125,0]){
   r.probes=0;
   const points=[];
   let prev=a;
   for(const [x,z] of route){
    const next=fromEdi([x,7.5+(z-7.5)*width]);
    const q=point(...next);
    if(!open(...next)||sheltered(nav,q)||!bellOpen(nav,prev,q)||
       nav.connected&&!nav.connected(prev,q))break;
    points.push(next);
    prev=q;
   }
   if(points.length>best.length)best=points;
   if(best.length===route.length)break;
  }
  r.probes=0;
  // On a severed street wait at the last safe turn. The source first
  // checks the centreline's footing again if even the start was lost.
  return best.length?best:[fromEdi([route[0][0],7.5])];
 };
 const skip=(name,pan)=>{r.cue={name,pan,time:g.time};};
 r.dog=g.quest.skip=paperDog(g,east,{skip,post:()=>skip('home',0)});
 runs.set(nav,r);
 return r;
}
function current(w,nav){
 const r=runs.get(nav);
 return r&&r.run===w&&r.seed===w.seed&&r.id===w.players[0]?.id&&r.frame<=w.frame&&
  r.dog.joined===!!w.skip?.joined?r:null;
}
export function knockSkip(w,p,nav,a,input){
 if(!a||!w.landing||!nav?.floor||!knockReach(w,p,nav)||input?.knock!==powerRequest(knockTarget(a),p.edges)||
    input.stale||input.unconfirmed||input.knife||p.gear?.knife||p.knifeUntil>w.time)return false;
 const r=allocate(w,p,nav,a),g=r.g;
 if(!r.dog.atHome)return false;
 g.time=w.time;g.yaw=Math.atan2(-input.dx||0,-input.dz||0);g.health=p.hp;
 // Source quest.js consumes the knock even when the player is healthy.
 record(w).knocked=true;
 const heal=Math.max(0,Math.min(35,100-p.hp));
 p.hp+=heal;r.dog.greet();
 g.notice='SKIP   /   '+(heal?'+'+heal+' HP':'FULL HEALTH');g.noticeTime=2;
 return true;
}
function match(d,a){return !!d&&d.id===a.id&&d.kind===a.kind&&d.until===a.until;}
function pickup(r,w,p,nav,h){
 // Gold forks, paid calls and moving lift prizes own their own route.
 const active=r.dog.delivering;
 let best=null,score=-Infinity;
 for(const a of w.pickups){
  if(a.kind<4||a.kind>9||a.call||a.fork||a.lift||a.until<=w.time||
     (active&&!match(r.drop,a))||Math.abs(a.y-(active?r.g.level:p.y))>.45||nav.inPool?.(a))continue;
  if(active||w.pickups.length===1){best=a;break;}
  // The source has one loose drop. With several, give the crouch to
  // the one under the sights. Never retarget a dog already in flight.
  const x=a.x-p.x,z=a.z-p.z,d=Math.hypot(x,z);
  if(d<=3.5||d>=27||a.until-w.time<=d/6+.5)continue;
  const dot=(x*h.dx+z*h.dz)/d;
  if(dot>score){score=dot;best=a;}
 }
 if(!best){r.drop=null;return null;}
 if(!match(r.drop,best))r.drop={id:best.id,kind:best.kind,until:best.until,p:[]};
 const d=r.drop;d.p[0]=best.x;d.p[1]=best.z;d.y=best.y;
 return best;
}
export function skipArrived(w,p,a,nav){
 if(!w.skip?.joined||!solo(w,nav))return;
 const r=current(w,nav);
 if(!r||p.id!==r.id||r.dog.delivering!=='carry'||!match(r.drop,a))return;
 // Only survival.collect can claim a gift. Arrival never awards it.
 r.g.time=w.time;r.g.wave=w.wave;r.g.p[0]=p.x;r.g.p[1]=p.z;
 r.dog.arrived(r.drop);w.skip.used=r.dog.used;
 w.skip.fetches=Math.min(65535,r.g.runStats.skip.fetches);
 r.drop=null;
}
export function tickSkip(w,nav,h,site,commit){
 if(!solo(w,nav)||!w.landing||!nav.floor){
  if(w.skip&&w.players.length>1)delete w.skip;
  if(nav)runs.delete(nav);
  return;
 }
 const stage=w.powerOn?w.lastCall?.stage||'call':'off',p=w.players[0];
 // A collapse can retire the receiver between the greeting and the
 // tape. Never start a chase from a vanished site or an old greeting.
 if(stage==='tape'&&!w.skip?.joined&&!site){runs.delete(nav);return;}
 let r=current(w,nav);
 if(stage!=='tape'&&!(stage==='done'&&w.skip?.joined)&&!r?.dog.pose&&!r?.g.noticeTime)return;
 if(stage==='done'&&r&&!r.dog.pose&&!r.g.noticeTime&&!r.drop&&
    (r.dog.used===w.wave||!w.pickups.length))return;
 if(!r||stage==='tape'&&!w.skip?.joined&&site&&
    (!r.g.route||site.x!==r.site.x||site.z!==r.site.z||site.y!==r.site.y)){
  if(!site&&stage!=='done')return;
  r=allocate(w,p,nav,site||w.landing);
 }
 const {dog,g}=r;
 if(!h||h.id!==p.id||h.unconfirmed||h.stale||h.seat!==p.seat||(h.respawn||0)!==p.respawn){
  runs.delete(nav);return;
 }
 r.probes=0;
 g.level=dog.pose?.y??(stage==='done'?p.y:r.site.y);
 // The source street cannot break. A stationary fold in Aftershock can
 // lose its deck while waiting to be caught. Never project it down into
 // the casino or across a new gap. The next tape step can reroute.
 if(dog.pose&&!dog.delivering){
  if(!g.nav.open(...dog.pose.p)){runs.delete(nav);return;}
 }
 r.frame=w.frame;
 g.time=w.time;g.wave=w.wave;g.health=p.hp;g.state=w.phase==='playing'?'wave':'break';
 g.noticeTime=Math.max(0,g.noticeTime-(w.time-r.at));r.at=w.time;
 g.p[0]=p.x;g.p[1]=p.z;
 g.yaw=Math.atan2(-h.dx||0,-h.dz||0);
 g.ride=!!(p.away||p.flightOwner||p.bloomTicks||p.gear?.post||p.gear?.edgeMaskHi||p.gear?.cycle||
  Math.abs(p.y-g.level)>1.9||nav.inPool?.(p));
 const a=stage==='done'&&dog.joined&&dog.used!==w.wave?pickup(r,w,p,nav,h):null;
 g.windfalls.drop=a?r.drop:null;
 if(a&&!dog.pose){
  const y=g.H(p.x,p.z);
  g.jump=y==null||Math.abs(p.y-y)>.08||!(h.dx*h.dx+h.dz*h.dz>.0001);
  g.slide=!!(h.slide||nav.skipSlide);g.crouch=(1.65-(h.eye??1.65))/.76;
  g.boss=w.guardCode&8?{boss:{signal:true}}:null;g.carillon=w.carillon;
  // Last Call owns the prompt during the tape replies. Don't spend the
  // one-time fetch lesson behind that dialogue or another timed task.
  const light=w.firstLight?.stage;
  g.deferLesson=w.lastCall.age<9.25||w.parade?.phase===2||!!w.rain?.left||
   !!(light&&light!=='idle'&&light!=='preview'&&light!=='won');
 }
 dog.update(.05,g.world,stage);
 if(dog.joined&&!w.skip?.joined){record(w).joined=true;commit?.();}
 if(a&&dog.delivering==='carry'){
  const d=r.drop;
  a.x=Math.fround(d.p[0]);a.y=Math.fround(d.y);a.z=Math.fround(d.p[1]);
 }
}
export function skipView(w,nav){
 if(!solo(w,nav))return null;
 const r=current(w,nav);
 if(r||w.phase!=='playing'||w.wave%5!==0)return r;
 // The encounter mixer visits this channel even before the tape quest.
 // Share its single voice with incoming packs, without creating a
 // companion, a parade ticket or any state in the room snapshot.
 let view=packs.get(w);
 if(!view){
  view={dog:{pose:null,delivering:null},g:{state:'wave',world:w,encounter:w}};
  packs.set(w,view);
 }
 return view;
}
