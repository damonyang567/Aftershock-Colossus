// Last Ride Out, simulation.js createRainCheck and createCuts. Keep the
// original prices, ordered gate stamps, holdout clocks and two-use ticket.
// These are real 3D walks around the theatre block and the upper promenade.
const prices=[7500,15000],seconds=[19,16],hinges=[0,1.86,0,1.463];
const names=['RAIN CHECK','NORTH CUT','FRONT DRIVE','SOUTH CUT'];
const cash=n=>n.toLocaleString('en-US');
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function route(stand,home,north,drive,south,turns){
 const point=([x,y,z])=>({x,y,z});
 const stations=[stand,north,drive,south].map(point);
 const sign=Math.sign(home[0]-stand[0]);
 const start=point(home),legs=[];
 for(let i=0;i<4;i++){
  const a=stations[i],b=stations[(i+1)%4];
  a.i=i;a.hinge=hinges[i];a.name=names[i];a.bit=i===1?1:i===3?2:0;
  legs.push([i?a:start,...turns[i].map(point),i===3?start:b]);
 }
 return {stations,legs,start,sign};
}
const town=route([-13.9,.15,-18.75],[-11.8,.15,-18.75],[0,.15,-23.49],[14,0,-13],[0,0,-1],[
 [[-11.8,.15,-23.15],[-3,.15,-23.15]],[[3,.15,-23.15],[14,0,-23.15]],[[14,0,-1]],[[-11.8,0,-1]]
]);
const ship=route([16.7,44,-40],[14.8,44,-40],[0,44,-53.5],[-12.25,44,-40],[0,44,-27.2],[
 [[14.8,44,-53.5]],[[-12.25,44,-53.5]],[[-12.25,44,-27.2]],[[14.8,44,-27.2]]
]);
const empty={used:0,claimed:0,left:0,leg:0,direction:0};
export function courseFor(map){return map===5?ship:map===2?town:null;}
function supported(nav,x,y,z){
 const hit=nav.grid.ray(x,y+.12,z,0,-1,0,.2,false);
 return hit&&hit.ny===1&&Math.abs(hit.d-.12)<.06;
}
function clearFloor(nav,a){
 const y=nav.floor(a.x,a.y,a.z);
 return y!=null&&Math.abs(y-a.y)<.08&&!nav.inPool?.(a);
}
function intact(nav,c){
 for(const a of c.stations){
  if(!supported(nav,a.x,a.y,a.z)||!a.bit&&!clearFloor(nav,a))return false;
  if(a.bit)for(const side of [-1,1]){
   if(!supported(nav,a.x,a.y,a.z+a.hinge*side))return false;
  }
 }
 return clearFloor(nav,c.start);
}
// Do a full support sweep before charging for a run. During the lap
// shortcuts are allowed, but a stamp still needs its actual dry floor.
function clearRoute(nav,c){
 for(const leg of c.legs)for(let i=1;i<leg.length;i++){
  const a=leg[i-1],b=leg[i],n=Math.ceil(distance(a,b)/.28);
  let y=a.y;
  for(let j=1;j<=n;j++){
   const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
   const next=nav.floor(x,y,z);
   if(next==null||Math.abs(y-next)>.35)return false;
   y=next;
  }
  if(Math.abs(y-b.y)>.08||!nav.clear(a,b))return false;
 }
 return true;
}
function finale(w){return !!(w.firstLight?.stage&&w.firstLight.stage!=='idle');}
function tape(w){
 const q=w.lastCall;
 return q?.stage==='tape'||q?.stage==='record'&&q.active;
}
function active(w,p,nav){
 return !!(nav?.solo&&w?.players?.length===1&&p?.hp>0&&!p.away&&
  !p.flightOwner&&!p.bloomTicks&&w.phase!=='lost'&&nav.grid?.ray&&nav.floor);
}
function circuit(w,p,nav,force=false){
 if(!active(w,p,nav))return null;
 const c=courseFor(nav.map);
 if(!c)return null;
 if(force||nav.rainScan==null||nav.rainRev!==nav.grid.revision||nav.rainScan>w.frame||w.frame-nav.rainScan>=11){
  nav.rainScan=w.frame;nav.rainRev=nav.grid.revision;
  nav.rainIntact=intact(nav,c);
 }
 return nav.rainIntact?c:null;
}
function gateAt(p,a){
 return Math.abs(p.x-a.x)<.85&&Math.abs(p.z-a.z)<=a.hinge;
}
function target(w,p,nav,c){
 if(!c||w.rain?.left||p.gear.cycle||p.gear.edgeMaskHi||p.knifeUntil>w.time)return;
 const a=c.stations[0];
 if(Math.abs(p.y-a.y)<=.84&&distance(p,a)<2.56&&(p.x-a.x)*c.sign>.4&&nav.clear(p,c.start))return a;
}
export function rainNear(w,p,nav){return target(w,p,nav,circuit(w,p,nav));}
function next(r,c,p){
 return r.direction?(4+r.direction*(r.leg+1))%4:
  distance(p,c.stations[1])<distance(p,c.stations[3])?1:3;
}
export function rainQuote(w,p){
 const r=w.rain||empty,active=r.left>0,remaining=2-r.used,index=active?r.used-1:r.used;
 const price=prices[index],limit=seconds[index],secondsLeft=Math.ceil(r.left/20);
 let action='RUN';
 if(active)action='RUNNING';
 else if(!remaining)action='SOLD OUT';
 else if(finale(w))action='FINISH FIRST LIGHT';
 else if(!p.bloomSpent)action='REVIVE FULL';
 else if(!w.powerOn)action='POWER OFF';
 else if((w.cuts||0)!==3)action=['OPEN BOTH CUTS','OPEN SOUTH CUT','OPEN NORTH CUT'][(w.cuts||0)];
 const free=!!(action==='REVIVE FULL'&&!r.used&&!r.claimed&&w.powerOn&&!p.treatTicks&&!tape(w));
 const redeem=action==='REVIVE FULL'&&!!r.claimed&&p.treat===2&&p.treatTicks>0;
 const goal=active?(r.direction?names[(4+r.direction*(r.leg+1))%4]:'EITHER CUT'):'';
 const detail=active?goal+' · '+secondsLeft+'s':action==='RUN'?limit+'s LAP FOR A REVIVE':action;
 const label=redeem?'TICKET IN HAND':free?'TICKET TWIST':detail;
 return {action,price,limit,detail,label,remaining,active,free,redeem,secondsLeft,goal};
}
function notice(w,nav,title,note,cue,step=0,ticks=48){
 nav.rainMessage={title,note,until:w.frame+ticks};
 nav.rainSound={cue,step,at:w.frame};
}
function site(nav,c,w,p,r){
 const laps=!!r.left;
 let dest=c.stations[0],hint='Earn back Bloom',price=r.used===2?'Sold out':!p.bloomSpent?'Full':prices[r.used],locked=!laps&&r.used===2;
 if(laps){
  dest=c.stations[next(r,c,p)];price=Math.ceil(r.left/20)+'s';hint=r.direction?dest.name:'Either cut';
 }else if(finale(w)){
  price='Finale';hint='Finish First Light';locked=true;
 }else if(!r.used&&r.claimed&&p.treat===2&&p.treatTicks){
  dest=w.stations.find(a=>a.kind==='gale')||dest;price='Free';hint='Gale Post draw';
 }else if(!locked&&!w.powerOn&&nav.powerSite){
  dest=nav.powerSite;price='Free';hint='Restore power';
 }else if(!p.bloomSpent&&!r.used&&!r.claimed&&!p.treatTicks&&w.powerOn&&!tape(w)){
  price='Free';hint='Ticket Twist';
 }else if(p.bloomSpent&&(w.cuts||0)!==3){
  dest=c.stations[(w.cuts||0)===1?3:(w.cuts||0)===2?1:next(r,c,p)];price=400;hint=dest.name;
 }
 const old=nav.rainSite;
 if(!old||old.x!==dest.x||old.z!==dest.z||old.y!==dest.y||old.price!==price||old.hint!==hint||old.locked!==locked)
  nav.rainSite={x:dest.x,y:dest.y,z:dest.z,kind:'rain',name:'Rain Check',price,hint,locked};
 nav.rainSite.active=laps;
 nav.rainSite.near=Math.abs(p.y-dest.y)<.84&&(dest.bit?
  distance(p,dest)<2.5&&Math.abs(p.z-dest.z)<=dest.hinge:dest.i===0?!!target(w,p,nav,c):distance(p,dest)<2.5);
}
export function useRain(w,p,nav,input,commit){
 if(!input.usePressed||input.choice!==7||input.keep||input.viewed!==p.gear.slot||input.swap||input.slot>=0)return false;
 const c=circuit(w,p,nav,true),a=target(w,p,nav,c);
 if(!a)return false;
 const r=w.rain||{...empty};
 {
  const q=rainQuote(w,p);
  if(q.free){
   p.treat=2;p.treatTicks=1800;r.claimed=1;
   notice(w,nav,'Ticket Twist','Free draw at Gale · 90s','buy',0,52);
  }else{
   if(q.action!=='RUN'||p.points<q.price)return true;
   if(!clearRoute(nav,c)){
    notice(w,nav,'Route blocked','No points spent','expire');return true;
   }
   p.points-=q.price;r.used++;r.left=q.limit*20;r.leg=r.direction=0;
   nav.rainMessage=null;nav.rainWonAt=undefined;nav.rainSound={cue:'open',at:w.frame};
  }
 }
 w.rain=r;site(nav,c,w,p,r);commit?.();return true;
}
export function rainStep(w,p,nav,commit){
 if(nav.rainSeed!==w.seed||w.frame<nav.rainFrame){
  nav.rainSeed=w.seed;nav.rainScan=nav.rainWonAt=undefined;
  nav.rainInvited=false;nav.rainMessage=nav.rainSound=null;
 }
 nav.rainFrame=w.frame;
 const c=circuit(w,p,nav),r=w.rain||empty;
 nav.rainCourse=c;
 if(!c)nav.rainSite=null;
 if(!r.left){
  if(!c)return;
  site(nav,c,w,p,r);
  if(p.bloomSpent&&!r.used&&!nav.rainInvited&&!finale(w)&&!tape(w)&&w.phase==='break'&&w.nextWave-w.time>=3.5&&
    !p.gear.post&&!p.gear.cycle&&!target(w,p,nav,c)&&!(nav.rainMessage?.until>w.frame)){
   const total=7500+400*Number(!((w.cuts||0)&1))+400*Number(!((w.cuts||0)&2));
   if(p.points>=total){
    nav.rainInvited=true;
    notice(w,nav,'Race for a revive','Pin Rain Check · '+cash(total)+' pts',null,0,60);
   }
  }
  return;
 }
 const was=Math.ceil(r.left/20);
 if(!c||!w.powerOn||(w.cuts||0)!==3||!p.bloomSpent||!--r.left){
  const broken=r.left>0;r.left=r.leg=r.direction=0;
  notice(w,nav,broken?'Lap broken':'Time up',r.used===2?'Ticket lost · Sold out':'Ticket lost','expire');
  if(c)site(nav,c,w,p,r);commit?.();return;
 }
 const [stand,north,drive,south]=c.stations;
 if(!r.leg){
  if(gateAt(p,north)&&Math.abs(p.y-north.y)<1.4)r.direction=1;
  else if(gateAt(p,south)&&Math.abs(p.y-south.y)<1.4)r.direction=-1;
 }
 const dest=c.stations[next(r,c,p)];
 const stamp=Math.abs(p.y-dest.y)<1.4&&(!r.leg?r.direction:r.leg===1?distance(p,drive)<2.85:
  r.leg===2?gateAt(p,r.direction===1?south:north):distance(p,stand)<2.56);
 if(stamp){
  if(++r.leg===4){
   r.left=r.leg=r.direction=0;p.bloomSpent=0;nav.rainWonAt=w.frame;
   notice(w,nav,'Rain Check','Bloom revive restored','rare',0,60);
  }else nav.rainSound={cue:'take',at:w.frame};
  commit?.();
 }else if(r.left<=80&&Math.ceil(r.left/20)!==was)
  nav.rainSound={cue:'tick',at:w.frame,step:Math.ceil(r.left/20)*2};
 site(nav,c,w,p,r);
}
export function rainPrompt(w,p,nav,phone,use){
 if(!nav?.solo||!p?.hp)return;
 const r=w.rain||empty,m=nav.rainMessage;
 if(!nav.rainCourse)return m&&m.until>w.frame&&m.title==='Lap broken'?m:null;
 if(r.left){
  const q=rainQuote(w,p);
  return {title:'Lap '+r.leg+'/4 · '+q.secondsLeft+'s',note:q.goal,clock:true};
 }
 const a=target(w,p,nav,nav.rainCourse);
 if(m&&m.until>w.frame&&(!a||m.title!=='Race for a revive'))return m;
 if(!a)return;
 const key=phone?'':use+'   ';
 const q=rainQuote(w,p);
 if(q.free)return {title:key+'Ticket Twist',note:'Free Gale draw · 90s',caption:'GET',enable:true};
 if(q.redeem)return {title:'Ticket in hand',note:'Use at Gale Post'};
 if(q.action!=='RUN')return {title:'Rain Check',note:q.action};
 const enable=p.points>=q.price;
 return {title:(enable?key:'')+'Rain Check · '+q.limit+'s',caption:'RUN',enable,
  note:(enable?cash(q.price)+' pts':'Need '+cash(q.price-p.points))+' · Revive '+(r.used+1)+'/2'};
}
