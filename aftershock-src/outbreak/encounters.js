// Outbreak v3 waves.js. Keep the original profile, roster,
// traits and formation director intact. Game-specific adapters follow.
// Scale movement only. Windups, cooldowns, damage and wave clocks stay in seconds.
export const zombiePace=.75;
// Commit harder after the full .67 s bellow. Three .16 m collision probes
// per 50 ms step is the existing worst case on an unobstructed charge.
export const chargeSpeed=9.6;

export function roundRules(){
  // Interpolate between playtest rounds. Speeds are m/s, intervals and rest are seconds.
  // Each special replaces a walker in the same budget and live cap.
  const waves={
    rest:9,banner:2.4,opening:2,clearBonus:50,kill:100,
    packEvery:5,heavyHealth:2.5,heavyPace:.8,heavyScale:1.24,
    sprintBoost:2.15*zombiePace,paceSpread:.055,healthSpread:.14,
    streetMin:21,streetMax:34,finalApproach:6,
    curve:[
      // round, total, hp, pace, runners, live cap, interval, contact damage
      [ 1,  6,  70, 2.42,  1,  4, 1.48, 10],
      [ 3, 10, 100, 2.51,  1,  6, 1.28, 13],
      [ 5, 14, 144, 2.56,  2,  8, 1.03, 16],
      [10, 25, 310, 3.46,  7, 12,  .79, 21],
      [15, 39, 515, 4.12, 15, 16,  .75, 25],
      [20, 55, 665, 4.62, 25, 19,  .73, 29],
      [30, 90, 980, 5.12, 48, 22,  .66, 34]
    ]
  };

  function roundPlan(round,rotation=0){
    const rows=waves.curve;
    let i=1;
    while(i<rows.length-1&&round>rows[i][0])i++;
    const a=rows[i-1],b=rows[i],t=(round-a[0])/(b[0]-a[0]);
    // Past the last row, taper toward one more step on the curve. This also
    // bounds the endless queue, health and live cap without a difficulty cliff.
    const ease=t<=1?t:2-1/t;
    const value=k=>a[k]+(b[k]-a[k])*ease;
    const pack=round%waves.packEvery===0?(round<=10?2:3):0;
    const plan={
      total:Math.round(value(1)),hp:Math.round(value(2)),speed:value(3)*zombiePace,
      runners:pack?0:Math.round(value(4)),cap:Math.round(value(5)),interval:value(6),
      damage:Math.round(value(7)),pack,heavy:round>1&&round%waves.packEvery===1,
      bonus:round*waves.clearBonus
    };
    plan.order=new Array(plan.total).fill(pack?'burnt':'walker');
    if(round>=12){
      const pressure=Math.min(1,(round-11)/16)**2;
      plan.rally={wait:18-11*pressure,size:Math.round(3+15*pressure),
        gap:.4-.29*pressure,room:1+(plan.cap*.6-1)*pressure,next:0,end:0,lane:null};
    }
    if(pack)return plan;
    // A single street arrival may have a companion a moment later. Every
    // slot still has to clear the live cap, even in the middle of a rush.
    plan.lanes=[];
    if(round<=4){
      // Keep the special introductions, but only in existing slots.
      // The runner count belongs to the creator, even in the first wave.
      if(round===1)plan.opening=3;
      if(round>=2&&plan.total>3){
        plan.order[3]='crawler';
        plan.lanes[3]='across';
      }
      if(round>=3&&plan.total>5){
        plan.order[5]='bloater';
        if(rotation)plan.escort=round===3?rotation:3-rotation;
      }
      if(round===4&&plan.total>2)plan.order[2]='brute';
      // Keep the original lead and fourth-round sprint. Extra runners
      // approach from the street before using the boarded porch.
      let remaining=Math.max(0,plan.runners);
      function runAt(i){
        if(remaining&&plan.order[i]==='walker'){
          plan.order[i]='sprinter';
          remaining--;
        }
      }
      runAt(0);
      if(round===4)runAt(8);
      for(let i=2;i<plan.total&&remaining;i++)runAt(i);
      runAt(1);
      plan.runners=Math.max(0,plan.runners)-remaining;
      return plan;
    }
    direct(plan,round,rotation);
    return plan;
  }

  // Each block after the Guard deals all three encounters, changing the
  // first one between blocks and runs. Keep the Guard's own opening clear.
  function direct(plan,round,rotation){
    const {total,heavy,order,lanes}=plan;
    const style=(round%5+Math.floor(round/5)+rotation)%3;
    if(!heavy)plan.title=['Cross Traffic','Low Road','Green Tide'][style];
    const late=round>=12&&!heavy;
    if(late)plan.hold={x:Infinity,z:Infinity,since:0};
    const beats=plan.beats=new Array(total).fill(1);
    const count=Math.max(2,Math.round((total-3)/8));
    let runners=plan.runners;
    if(heavy){
      order[0]='heavy';
      // Give the Guard the opening entrance. Support still consumes
      // its usual slots after the first gap on the shared wave clock.
      plan.opening=1;
    }
    for(let i=0;i<count;i++){
      // Offset each crest within its share of the round. The slow third
      // beat leaves time to turn or break out before the next approach.
      const n=Math.floor((i+.3)*(total-3)/count)+(i+round+rotation)%2+(heavy?2:1);
      const kind=heavy?i%2:style;
      lanes[n]='lead';
      lanes[n+1]=kind===0?'across':'along';
      lanes[n+2]=kind===1||late&&i%2===0?'across':'along';
      beats[n]=kind===1?.38:.46;
      beats[n+1]=kind===0?.42:.53;
      beats[n+2]=3-beats[n]-beats[n+1];
      // Later the first two turn up on the heels of a decoy. Leave a
      // longer regrouping window after all four have picked a direction.
      if(late){
        beats[n-1]=.52;
        beats[n+2]+=.48;
      }
      if(kind===0){
        order[n]=order[n+1]='sprinter';runners-=2;
      }else if(kind===1){
        order[n]=order[n+1]='crawler';
      }else{
        order[n]='bloater';
        order[n+1]='walker';
      }
    }
    // Deal the supporting cast between crests. Keep the first window
    // upright and specials off the entry animations. The last few stay
    // mobile so the round doesn't end with a lone brute on a long route.
    const spare=[];
    for(let i=2;i<total-2;i++)if(!lanes[i]&&i%3!==1)spare.push(i);
    const [brute]=spare.splice(Math.floor(spare.length*(heavy?.54:.28)),1);
    order[brute]='brute';
    const low=!heavy&&style===1,green=!heavy&&style===2;
    const crawlers=low||heavy?0:Math.ceil(total/12);
    const bloaters=green?0:Math.ceil(total/16);
    const extras=crawlers+bloaters;
    for(let i=0;i<extras;i++){
      const slot=spare[Math.floor((i+.5)*spare.length/extras)];
      order[slot]=Math.floor((i+1)*crawlers/extras)>Math.floor(i*crawlers/extras)?'crawler':'bloater';
    }
    const open=[];
    for(let i=0;i<total;i++)if(order[i]==='walker'&&order[i-1]!=='bloater')open.push(i);
    for(let i=0;i<runners;i++)order[open[Math.floor((i+.5)*open.length/runners)]]='sprinter';
  }

  function member(plan,slot,variation){
    // Give the quicker builds a little less health. A new damage threshold
    // should affect part of the crowd before it affects the whole street.
    const offset=2*variation-1,speed=plan.speed*(1+offset*waves.paceSpread);
    const hp=Math.round(plan.hp*(1-offset*waves.healthSpread));
    const kind=plan.order[slot]||'walker';
    if(kind==='burnt')return {kind,hp:Math.round(hp*.53),speed:Math.min(8.9*zombiePace,5.25*zombiePace+speed*.67),
      scale:.94+variation*.12,low:true};
    if(kind==='crawler')return {kind,hp:Math.round(hp*.62),speed:speed+2.66*zombiePace,
      low:true,build:.31,outfit:2,coat:0x78c4bd,pants:0x798b91};
    if(kind==='bloater')return {kind,hp:Math.round(hp*1.17),speed:speed*.87,
      scale:1.06,build:1,outfit:0,coat:0xb2bd64,pants:0x756847,fuse:0};
    if(kind==='brute')return {kind,hp:Math.round(plan.hp*2.8),speed:speed*.79,
      scale:1.31,build:1,outfit:1,coat:0x746269,pants:0x686168,charge:0,recover:0};
    if(kind==='heavy')return {
      kind:'heavy',hp:Math.round(plan.hp*waves.heavyHealth),speed:speed*waves.heavyPace,
      scale:waves.heavyScale,build:1,outfit:1,coat:0xa13927,pants:0x554b4b
    };
    if(kind==='sprinter')return {
      kind:'sprinter',hp,speed:speed+waves.sprintBoost,build:.14,outfit:2,coat:0xffb64c
    };
    return {kind:'walker',hp,speed};
  }

  // Leave pairs or trios at the end, never one isolated runner. Use the
  // same split for the live-cap check and the actual arrival.
  function groupSize(plan,pending,total=plan.total){
    if(!plan.pack)return 1;
    // A group larger than the creator's live limit could never enter.
    if(pending<=3)return Math.min(plan.cap,pending);
    // Spare a little space between two triplets and the next pair. Late
    // packs stay on the street long enough to lead into a Guard round.
    const slot=total-pending;
    const group=pending===4||plan.pack===3&&slot%8===6?2:plan.pack;
    return Math.min(plan.cap,group);
  }

  return {waves,roundPlan,member,groupSize};
}

// A snapshot carries only the wave and seed.
const {roundPlan,waves,member,groupSize}=roundRules();
const firstBeats=[1,.92,1.12,1.11,1.21],earlyBeats=[.8,.84,1.12,.74,1.26,1.12];
const numeric={walker:0,sprinter:1,brute:2,crawler:3,bloater:4,burnt:5,heavy:6};
// Rows generated by roundPlan do not change during play. Reuse one per
// rotation so a late join, a second room or a rewind sees identical lanes.
const cached=[null,null,null];
export function formation(wave,seed=0){
 const rotation=wave<=1?0:(seed>>>0)%3;
 let prior=cached[rotation];
 if(!prior||prior.wave!==wave){
  const row=roundPlan(wave,rotation);
  row.wave=wave;
  cached[rotation]=prior=row;
 }
 return prior;
}
export function plan(wave,n){
 const q=formation(wave);
 // Through four players, the source increases health and cadence, not
 // wave size. Extra seats stretch only the roster and the live cap.
 const extra=Math.max(0,Math.min(10,n)-4);
 const ratio=1+extra*.25;
 return {total:Math.round(q.total*ratio),hp:q.hp,speed:q.speed,runners:Math.round(q.runners*ratio),
  cap:Math.min(24,q.cap+extra*2),gap:q.interval,damage:q.damage};
}
// An actual trigger pull also answers a runner call. Keep that short
// response in the replicated shot ring, not an unshared serial cache.
function responding(w,p){
 for(let k=(w.events?.length||0)-1;k>=0;k--){
  const e=w.events[k];
  if(w.frame-Math.round(e.at*20)>=28)break;
  if(e.owner===p.id&&e.kind===101)return true;
 }
 return false;
}
function partners(w,paired=false){
 let count=0;
 for(let i=0;i<w.players.length;i++){
  const p=w.players[i];
  if(p.away||p.flightOwner)continue;
  // A downed seat suspends the rush between pairs, even if the other
  // four seats are already contributing at the maximum squad rate.
  if(!(p.hp>0)){if(paired)return 0;continue;}
  if(count<4&&(p.movedUntil>w.time||p.helpTicks>0||paired&&responding(w,p))){
   if(++count===4&&!paired)return 3;
  }
 }
 return Math.max(0,count-1);
}
export function entrant(w,slot,seed){
 const q=formation(w.wave,w.seed);
 // A wave that was already in progress keeps its number of pending slots.
 // Continue the same order for a bigger lobby, with only one Guard.
 const source=slot%q.total;
 const spec=member(q,source,seed/4294967296);
 const kind=spec.kind==='heavy'&&slot!==0?0:numeric[spec.kind];
 let hp=spec.hp,speed=spec.speed;
 if(kind===6)hp=Math.round(q.hp*5.75);
 else if(spec.kind==='heavy'){
  const v=seed/2147483648-1;
  hp=Math.round(q.hp*(1-v*.14));speed=q.speed*(1+v*.055);
 }
 const n=partners(w);
 if(n)hp=Math.round(hp*(1+n*(kind===6?.38:kind===2?.16:.29)));
 return {kind,hp,speed};
}
// Outbreak deals pairs or 3 + 3 + 2. Index the actual crew's roster.
// Start in the current block and let the final pair absorb a lone tail.
// A retry needs no stored pack cursor.
function packLead(q,total,slot){
 const at=Math.min(slot,Math.max(0,total-2));
 if(q.pack===2)return at-at%2;
 let first=at-at%8;
 while(first<at){
  const next=first+groupSize(q,total-first,total);
  if(next>at)break;
  first=next;
 }
 return first;
}
// Last Ride Out simulation.js wave(), spawn() and the group admission cap.
// An unarmed solo preview is the one exception to the opening batch.
export function arrivalSize(w,cap,preview){
 if(!w.left)return 0;
 if(w.wave>10||preview)return 1;
 const q=formation(w.wave,w.seed),slot=w.total-w.left;
 if(q.pack){
  const first=packLead(q,w.total,slot);
  return Math.min(cap,first+groupSize(q,w.total-first,w.total)-slot);
 }
 const opening=Math.min(q.opening??waves.opening,cap,w.total);
 return Math.max(1,opening-slot);
}
export function wingIndex(w,slot){
 const q=formation(w.wave,w.seed);
 return q.pack?slot-packLead(q,w.total,slot):0;
}
export function laneAngle(w,slot,view){
 const q=formation(w.wave,w.seed);
 if(q.pack){
  const first=packLead(q,w.total,slot);
  const side=((first+(w.seed>>>0))%3===0?-1:1);
  return view+side*((slot-first)*.39-.24);
 }
 const i=slot%q.total,lane=q.lanes?.[i];
 // Hint the visible street for the first Guard and the Brute's approach.
 // Actual concealment, route, occupied feet and cover still decide entry.
 if(!slot&&q.heavy)return view;
 if(q.order[i]==='brute')return view+(((w.seed+slot)&1)?.18:-.18);
 if(!lane)return null;
 if(lane==='lead')return view;
 const side=(slot+w.wave)%2?1:-1;
 // waves.js streetEntry uses the last actual approach, even after a
 // camera turn. Split across its far shoulder or trail it by a few metres.
 // This is only a proposal. The normal floor and cover checks still win.
 const p=w.players?.length===1&&w.players[0],last=p&&w.enemies?.at(-1);
 if(w.wave>=6&&last&&last.id===w.serial&&last.hp>0&&!last.falling&&
    p.hp>=60&&!p.line&&w.time-p.hurtAt>=5&&Math.abs(p.y-last.y)<1.8){
  const dx=p.x-last.x,dz=p.z-last.z,d2=dx*dx+dz*dz;
  if(d2>=36&&d2<=waves.streetMax**2)
   return Math.atan2(dx,dz)+side*(lane==='across'?2.05:d2>225?.18:.33);
 }
 return view+side*(lane==='across'?1.15:.33);
}
export function entranceGap(w,slot){
 const q=formation(w.wave,w.seed),i=slot%q.total;
 if(!slot&&q.heavy)return 2.2;
 if(q.pack){
  const first=packLead(q,w.total,slot);
  if(slot<first+groupSize(q,w.total-first,w.total)-1)return 0;
  const pulse=Math.floor(first/q.pack)%2;
  return (1.05+q.pack*.15+q.interval*1.1)*(pulse?1.22:.78);
 }
 if(slot<(q.opening??waves.opening)-1)return 0;
 if(q.beats)return q.interval*q.beats[i];
 if(q.total===6)return q.interval*(firstBeats[i]||1);
 if(q.total<=10)return q.interval*earlyBeats[i%6];
 return q.interval*(i%3===2?1.42:.79);
}
// Original squadPace and arrivalRate. Keep the clock in spawnAt rather
// than in an unreplicated timer. A close crowd eases pressure immediately.
function squadPace(w,alive,paired,follow){
 const n=partners(w,paired);
 if(!n)return 1;
 if(!alive)return follow?3+n*4.5:2.4+.75*n;
 if(w.total-w.left===2&&alive===2)return 1;
 return follow?1+n*4.5:1+n*(alive<=2?.51:.27);
}
export function clockRate(w,alive,slowed=false){
 const enemies=w.enemies,count=enemies.length,pack=w.wave%waves.packEvery===0;
 const paired=pack&&w.wave<=10,follow=paired&&(w.total-w.left)%4===2&&count<=2;
 let team=w.players.length>1&&!slowed?squadPace(w,count,paired,follow):1;
 if(!count)return team*(pack?1.65:1.75);
 // v3 arrivalRate counts entries against the live cap in every round,
 // but a buried runner or a boarded walker cannot surround anyone yet.
 let first=0;
 while(first<count&&enemies[first].action>=10)first++;
 if(first===count)return team*1.32;
 const limit=follow?1:2;
 if(count<4&&(team===1||count-first<limit))return team;
 // One distance test supplies both squadPace's 7 m check and the
 // 8 m crowd relief. Keep the tightest result across the whole crew.
 let near=0;
 for(let j=0;j<alive.length;j++){
  const p=alive[j];
  let close=0,tight=0;
  for(let i=first;i<count;i++){
   const e=enemies[i];
   if(e.action>=10)continue;
   const d=(e.x-p.x)**2+(e.y-p.y)**2+(e.z-p.z)**2;
   if(!(d<64))continue;
   if(d<49&&++tight===limit)team=1;
   if(++close>=3&&team===1&&count>=4)return .3;
  }
  if(close>near)near=close;
 }
 return count<4||near<2?team:team*(near===2?.6:.3);
}

// Meridian street circuit. The hit test and the depth-tested bulbs use
// the same positions, including the loose fuse hanging from each span.
export const streetArc=149,filament=0,transformer=1,wreck=2;
export function streetWiring(lamps,box){
 const taps=[];
 function tap(a,x,y,z,r,size=0,type=filament){
  taps.push({x,y,z,r,size,type,key:a.i??3});
 }
 for(const a of lamps)if(a){
  // A hit on the enamel meter or the lamp head trips the same fuse.
  for(let i=0;i<12;i++)tap(a,a.x,a.y+.2+.38*i,a.z,i===11?.54:.26,0,i===3||i===4?transformer:filament);
  tap(a,a.x,a.y+1.34,a.z,.44,.58,transformer);
  tap(a,a.x,a.y+.08,a.z,1.12,.84);
 }
 if(box){
  tap(box,box.x,box.y+.34,box.z,.72,.72,transformer);
  tap(box,box.x,box.y+.06,box.z,1.42,0,transformer);
 }
 function strand(a,b){
  if(!a||!b)return;
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  if(d<4||d>24)return;
  const steps=Math.ceil(d/.47),joint=Math.round(steps*.25);
  for(let i=1;i<steps;i++){
   const u=i/steps,sag=Math.sin(Math.PI*u);
   const x=a.x+dx*u-sag*1.08*dz/d,z=a.z+dz*u+sag*1.08*dx/d;
   const y=a.y+4.3+(b.y-a.y+(b===box?-3.74:0))*u-1.55*sag;
   const pole=u<.5?a:b;
   tap(pole,x,y,z,.32,i%3===0?.52:.34,pole===box?transformer:filament);
   if(i!==joint||b===box)continue;
   const n=Math.ceil((y-a.y-1.46)/.28);
   for(let j=1;j<=n;j++)tap(a,x,y-(y-a.y-1.46)*j/n,z,.32,j===n?.86:.32);
   tap(a,x,a.y+.07,z,1.25,.96);
  }
 }
 strand(lamps[1],lamps[0]);
 strand(lamps[1],lamps[2]);
 strand(lamps[1],box);
 return taps;
}

// Test the finite, confirmed shot. A hit on a nearer actor or wall clips
// the ray. Explosions instead test one point with their own small reach.
export function streetContact(taps,fires,a,b,blast){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len2=dx*dx+dy*dy+dz*dz;
 if(!Number.isFinite(len2)||(!blast&&len2<1e-8))return;
 let best=Infinity,hit;
 function test(x,y,z,r,tap){
  const u=x-a.x,v=y-a.y,l=z-a.z;
  const t=blast?0:Math.min(1,(u*dx+v*dy+l*dz)/len2);
  if(t<0)return;
  const d2=(u-t*dx)**2+(v-t*dy)**2+(l-t*dz)**2;
  if(d2>(r+blast)**2)return;
  // Only a road impact may reach a ground contact just beyond its
  // centre. A wreck can hide a live flame behind its own bodywork.
  if(t===1){
   if(b.kind!==106)return;
   if(tap?y>.45||!road(b.mat):!bodywork.includes(b.mat))return;
  }
  const score=t*len2+d2;
  if(!(score<best))return;
  best=score;
  hit=tap||{x,y,z,type:wreck,key:4};
 }
 for(const p of taps)test(p.x,p.y,p.z,p.r,p);
 // A shot can cut through the flame above a wreck before touching
 // anything solid. Use the solver's current fire centres, never old FX.
 for(let i=0;i<fires?.length;i+=6)
  test(fires[i],fires[i+1]+.3,fires[i+2],.88,null);
 if(hit||blast||b.kind!==106)return hit;
 const m=b.mat;
 if(m===17||m===19)return {x:b.x,y:b.y,z:b.z,type:wreck,key:4};
 if(m===18||m===50||m===52||m===53)return {x:b.x,y:b.y,z:b.z,type:filament,key:5};
}

export const streetReach=type=>type===transformer?6.8:type===wreck?5.2:5.7;
export const streetCool=type=>type===transformer?16:type===wreck?12.5:10;
const bodywork=[11,17,19,29,30,31,32,33,34,37,47,54];
const road=m=>m===4||m===21||m===22||m===23;
export const streetSurface=hit=>hit?.ny>.8&&road(hit.mat);
// Prefer a closing bite, then the nearest conductor. A second branch
// can still spring from the wet patch after the first one runs dry.
export function streetTarget(c,enemies,nav){
 let best=Infinity,target,from,close;
 for(const e of enemies){
  if(!(e.hp>0)||e.dead||e.kind===6||e.falling||e.action>=10||c.bank.seen.has(e.id))continue;
  const root=c.root,d2=(e.x-root.x)**2+(e.z-root.z)**2;
  if(!(d2<=144&&Math.abs(root.y-e.y)<.62))continue;
  for(let i=0;i<(c.tip===root?1:2);i++){
   const p=i?root:c.tip;
   const near=p===root?d2:(e.x-p.x)**2+(e.z-p.z)**2;
   const reach=p===root?streetReach(root.type):5.65;
   const score=near+(i?4:0)-(e.windup?18:0);
   const splash=!c.hops&&near<2.7**2;
   if(!(near<=reach*reach&&(splash||score<best))||!nav.clear(p,e)||!nav.onFloor(e))continue;
   if(!streetSurface(nav.trace(e.x,e.y+.21,e.z,0,-1,0,.48)))continue;
   if(p===root&&nav.trace(p.x,p.y+.35,p.z,e.x-p.x,e.y-p.y,e.z-p.z,Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z)))continue;
   // Sever a connection across a crater or a low concrete median.
   const mid=nav.trace((p.x+e.x)/2,p.y+.46,(p.z+e.z)/2,0,-1,0,.91);
   if(!streetSurface(mid))continue;
   if(splash)(close??=[]).push(e);
   if(score<best){best=score;target=e;from=p;}
  }
 }
 return target&&{target,from,close};
}
