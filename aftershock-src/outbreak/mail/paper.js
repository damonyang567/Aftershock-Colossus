import {stories,replySeconds} from './stories.js';
import {readAlbum} from './album.js';
import {profile,recoverLetter} from './profile.js';
import {placeLetter,site,stillStanding,supported} from './sites.js';
import {timedObjective} from '../carillon.js';
const ids=Object.keys(stories);

function solo(w,nav){
 return nav?.solo&&(nav.map===2||nav.map===5)&&w.players.length===1&&
  !w.bot&&!w.benchmark&&!w.runStats?.demo&&!w.runStats?.coop;
}

function completed(book){
 let n=0;
 for(const count of book.values())if(count===3)n++;
 return n;
}
export function readLetters(){
 const book=readAlbum(profile());
 if(!book.size)return null;
 return {pages:[...book].reverse(),count:completed(book)+'/'+ids.length};
}
export function finishedStories(){return profile().rules.finishedStories();}
export function retryPaper(w){
 const retry=w?.paperRoute?.retry;
 if(!retry)return false;
 profile().retry=retry;
 return true;
}
// Only a full ending needs a tally. A late profile merge can change it
// while the stamp is still up, without touching the ordinary HUD path.
function albumReceipt(row){
 let printed,version;
 return (id,text)=>{
  if(version!==row.json){
   const book=readAlbum(row),n=completed(book);
   const label=n===ids.length?'★ Album':'Album';
   printed=book.get(id)===3?label+' '+n+'/'+ids.length+' · '+text:text;
   version=row.json;
  }
  return printed;
 };
}
function install(w,p,nav){
 const row=profile(),code=w.paperRun||0;
 const id=Number.isInteger(code)&&code>0&&code<=31?ids[(code&7)-1]:undefined;
 const saved=id?code>>3:0;
 const g={
  running:saved<3,world:{},p:[p.x,p.z],level:p.y,paperRoute:row.previous,noticeTime:0,
  firingUntil:0,withAlbum:albumReceipt(row),
  get state(){return w.phase==='lost'?'over':w.phase==='playing'?'wave':w.phase;},
  get time(){return w.time;},
  get health(){return p.hp;},set health(n){p.hp=n;},
  get downTime(){return !(p.hp>0);},
  get runStats(){return w.runStats??={};},
  get rushHour(){return nav.rushHour||w.rushHour;},
  get cycle(){return p.gear?.cycle;},
  get coop(){return !nav.solo||w.players.length!==1;},
  // Mail never competes with a timed call, a sight picture or a rescue.
  // Read these only when the HUD has room, including after the last catch.
  get hideMail(){
   return nav.awaitingStart||nav.soloPaused||nav.bellBlocked||nav.bellChart||
    w.phase==='lost'||p.away||p.flightOwner||p.bloomTicks||p.rescueAt||p.line||
    p.gear?.edgeMaskHi||p.gear?.post||p.gear?.cycle||p.gear?.ads>.18||
    w.time-p.hurtAt<.48||w.guardUntil>w.time||w.carillon?.pulse||timedObjective(w);
  },
  get fighting(){
   return this.firingUntil>w.time||p.knifeUntil>w.time||p.gear?.charge||p.gear?.reload||
    p.gear?.cooldown>0||w.time-p.hitAt<.65||w.time-p.hurtAt<1.5;
  },
  // A cabin directly below, a jump over the pin, or a hole between
  // the player and the envelope must never count as a walk-up.
  canTake(item){
   if(!item.near||!nav.clear?.(p,item)||!nav.connected(p,item))return false;
   const floor=nav.floor?nav.floor(p.x,p.y,p.z):nav.onFloor(p)?p.y:null;
   return floor!=null&&Math.abs(floor-p.y)<=.09&&supported(nav,item);
  }
 };
 // Keep the same stop through a checkpoint, without repeating any sound,
 // credit, letter entry, or full heal. A retry is a new run with zero mail.
 const retry=id?{id,checkpoint:true}:row.retry;
 const sound={post(cue){w.paperCue={cue,at:w.time};}};
 // A restored route has already spent its draw. Fresh runs and retries
 // still spend exactly one, as in Last Ride Out's pickRoute.
 const route=row.rules.createPaperRoute(g,g.world,sound,retry,undefined,saved);
 if(!id)row.retry=null;
 if(saved&&!w.runStats?.streetReview)recoverLetter(row,id,saved);
 row.previous={first:route.first};
 w.paperRoute=g.paperRoute=route;
 w.paperRun=(ids.indexOf(route.id)+1)|(route.found<<3);
 if(route.complete)g.runStats.paperRoute=true;
 if(route.id==='plane'&&route.found<2){
  // Outbreak's 58.2 m flight starts in the running lane, 2.33 m
  // beside the sign. Mirror it for the starboard walk.
  const gate=site(nav.map,'rivendell');
  g.flight={x:gate.x,y:gate.y,z:gate.z+58.2,lane:gate.x+2.33*gate.dx};
  g.breezeway={open:true};
 }
 w.mailView=g;
 // The checkpoint stores just five bits. Replay the placements in
 // order on the live floor. A displaced first stop can move the second.
 if(saved&&route.objective){
  const {stops}=stories[id];
  const first=saved===2?placeLetter(nav,{},stops[0],undefined,stops[1]).landmark:undefined;
  placeLetter(nav,route.previous,stops[saved-1],first,stops[saved]);
 }
 g.letter=locate(route,nav);
 return g;
}
// An already-lost solo checkpoint never receives another simulation step.
// Recover its album and retry flag without playing old rewards.
export function restorePaper(w,p,nav){
 if(w?.paperRun&&!w.mailView&&p&&solo(w,nav)&&nav.onFloor&&nav.connected)install(w,p,nav);
}
function locate(route,nav){
 const item=route.objective;
 if(!item)return;
 const {stops}=stories[route.id],n=route.found;
 return placeLetter(nav,item,stops[n],route.previous?.landmark??stops[n-1],stops[n+1]);
}
export function stepPaper(w,p,h,nav,commit){
 const view=w.mailView;
 if((view&&!view.running)||!solo(w,nav)||!nav.grid?.ray||
    !nav.onFloor||!nav.connected||!h||h.stale||h.unconfirmed||h.seat!==p.seat||
    (h.id!=null&&h.id!==p.id)||(h.respawn||0)!==p.respawn||p.away||!(p.hp>0)||nav.soloPaused)return;
 const g=view||install(w,p,nav);
 const route=g.paperRoute,item=g.letter;
 // The permanent reward lives in runStats. Retire the simulation and
 // picture together once the last stamp has finished lifting away.
 if(!item&&(!w.paperCue||w.time-w.paperCue.at>=replySeconds)){
  g.running=false;
  return;
 }
 if(h.buttons&1)g.firingUntil=w.time+.65;
 if(!item)return;
 g.p[0]=p.x;g.p[1]=p.z;g.level=p.y;
 if(w.frame%20===0&&!stillStanding(nav,item))locate(route,nav);
 if(item.blocked)return;
 const dx=item.p[0]-p.x,dz=item.p[1]-p.z,near=dx*dx+dz*dz;
 // Don't call a runner back to a letter behind them. Within four
 // metres both approaches, including the back of the box, still work.
 item.near=near<=169&&Math.abs(p.y-item.y)<1&&(near<=16||h.dx==null||dx*h.dx+dz*h.dz>=0);
 if(g.flight&&route.found===1){
  const gate=g.flight;
  g.breezeway.crossed=item.landmark===item.key&&Math.abs(p.x-gate.lane)<2&&
   Math.abs(p.y-gate.y)<.6&&p.z>=gate.z&&p.z<=gate.z+4.5;
 }
 if(near>16&&!route.leaving&&!g.breezeway?.crossed)return;
 if(nav.awaitingStart||p.flightOwner||p.bloomTicks||p.gear?.edgeMaskHi||p.gear?.post||
    p.gear?.cycle||nav.inPool?.(p))return;
 const before=route.found;
 route.update();
 if(before===route.found)return;
 if(g.breezeway)g.breezeway.crossed=false;
 w.paperRun=(w.paperRun&7)|(route.found<<3);
 g.letter=locate(route,nav);
 commit?.();
}
