// One set of inputs. A named target can help the aim, never the result.
// In particular a ray in the reticle isn't proof a rocket arrived.
import {keyLabel} from '../games/bindings.js';
import {pad,glyph,touchLayout} from '../games/pad.js';
import {specialAction,specialCheck} from './specials.js';
import {observeWreckage,signDown,entranceOpen,surveyHotel} from './wreckage.js';
import {storyEvent} from './telemetry.js';
import {cue,flash} from './radio.js';


const verbs={train:'Send',dam:'Open',safe:'Start',city:'Arm',pumps:'Pump',vault:'Open',scuttle:'Flood',
 railCut:'Cut',winch:'Tow',gold:'Pull',craneSeat:'Link',craneFire:'Blast',craneSwing:'Swing'};
const labels={lift:'Lift',throw:'Throw',hit:'Fire',wire:'Plant',blast:'Blast',damage:'Fire',special:'Fire'};
const between=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const dist=(p,b)=>Math.hypot(p.x-b[0],p.y-b[1],p.z-b[2]);
const removed=s=>(s.liveStats||s.stats)?.removed||0;
const held=s=>s.status?.hands?.find(h=>h.owner===s.owner);
const fullTurn=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function lookAt(look,c,b,f){
 const x=c.x-b[0],z=c.z-b[2],d=Math.hypot(x,z);
 if(d>.001)look.turn+=fullTurn(Math.atan2(x,z)-look.turn)*f;
 const pitch=Math.max(-1.5,Math.min(1.5,Math.atan2(b[1]-c.y,d)));
 look.tilt+=(pitch-look.tilt)*f;
}
export function alignment(c,look,b){
 const x=b[0]-c.x,y=b[1]-c.y,z=b[2]-c.z,k=Math.cos(look.tilt);
 return (y*Math.sin(look.tilt)-(x*Math.sin(look.turn)+z*Math.cos(look.turn))*k)/Math.max(.001,Math.hypot(x,y,z));
}
export function place(s,p,look,grid,aim){
 const q=s.story,m=q.mission,a=m.start;
 if(grid)surveyHotel(s,q,grid,aim);
 s.rail=s.north=s.station=-1;s.map=s.cinema=0;s.fly=!!m.fly;
 p.x=a[0];p.y=a[1];p.z=a[2];look.turn=look.tilt=0;
 lookAt(look,{x:p.x,y:p.y+1.65,z:p.z},q.step?q.target:m.look||q.target,1);
 q.aim=null;q.focus=false;q.edge=false;q.placed=true;
}
function setup(s,q,o){
 q.obj=o;q.target=o.at;q.progress=0;q.tag='';q.lock=false;q.cone=0;
 q.framing=null;q.frameDone=false;q.centerAction='';q.direct=q.poked=false;
 q.hint='';q.focus=false;q.aim=null;q.age=0;q.hinted=false;q.stalled=false;
 q.extra={base:removed(s),last:s.status?.last?.i||0,sent:-20,misses:0};
 q.action=verbs[o.action]||labels[o.kind]||'';
 q.tool=['lift','throw'].includes(o.kind)?9:['wire','blast'].includes(o.kind)?4:0;
 q.help='';q.scan=0;
}
export function prepare(s,q){setup(s,q,q.mission.steps[q.step]);}
function redirect(s,q,o,text){
 q.recovered=true;
 setup(s,q,o);q.recovery=true;
 flash(q,text,2.4);cue(q,'focus');storyEvent(q,'rewind');
}
export function issued(s,a){
 const q=s.story;
 if(q.phase!=='playing'||a.owner!==q.owner)return;
 if(a.tool===0){
  q.shots++;q.pending.set(a.seed,{step:q.step,at:q.activeTime});
  if(q.pending.size>40)q.pending.delete(q.pending.keys().next().value);
 }else if(a.tool===4&&!a.alt){q.shots++;q.packs.add(a.seed);}
 else if(a.tool===10){
  q.lift={seed:a.seed,lock:q.lock,at:q.activeTime,hit:s.hit&&s.hit.d};
 }else if(a.tool===12&&!a.alt&&q.obj.kind==='throw'){
  q.releaseAt=q.activeTime;
 }
}
export function packet(s,data){
 const q=s.story;
 if(q.phase==='loading'||q.epoch!==data.resetTick&&data.resetTick!=null)return;
 for(const e of data.effects||[]){
  if(e.k!==15||!e.stop||e.owner!==q.owner||!q.pending.has(e.seed))continue;
  const shot=q.pending.get(e.seed);
  q.pending.delete(e.seed);
  if(e.impact&&Number.isFinite(e.x+e.y+e.z)){
   const at=[e.x,e.y,e.z];
   q.impacts.push(at);
   if(q.impacts.length>96)q.impacts.shift();
   if(q.step===shot.step&&q.obj.kind==='hit'&&between(q.obj.at,at)>(q.obj.r||3.6)){
    q.extra.misses++;storyEvent(q,'miss');
    if(q.extra.misses===1)flash(q,q.mission.id===1?'Aim at the green diamond':'Shot blocked · Find a clear angle');
   }
  }
 }
 observeWreckage(s,q,data);
}
export function indicate(q,kind,range){
 const phone=touchLayout()&&!pad.active,action=q.action.toLowerCase();
 if(kind==='scan')return !range?'Move closer':!q.started?'Move or focus to begin':'Hold the marker in your sights';
 if(kind==='go')return phone?'Move to the marker':(pad.active?glyph('L'):keyLabel('move'))+' to move  ·  '+keyLabel('fly')+' to fly';
 if(kind==='lift')return phone?'Hold Lift':pad.active?'Hold '+glyph('RT')+' to lift':'Hold click to lift';
 if(kind==='throw')return 'Aim and release to throw';
 if(!action)return '';
 return phone?'Tap '+q.action:(pad.active?glyph('RT'):'Click')+' to '+action;
}
function packState(s,q){
 return (s.charges||[]).filter(a=>a.owner===s.owner&&q.packs.has(a.seed));
}
export function evidence(s,q,o,dt,p,c,press,issue,range,check){
 const extra=q.extra;
 switch(o.kind){
  case 'go':return dist(p,o.at)<=(o.r||3.6);
  case 'scan':
   q.scan=q.lock&&range?q.scan+dt:Math.max(0,q.scan-2.5*dt);
   q.progress=Math.min(1,q.scan/(o.hold||1.2));
   q.tag=range?'':'WITHIN '+o.range+' M';
   return q.progress>=1;
  case 'hit':
   return q.impacts.some(at=>between(at,o.at)<=(o.r||3.6))||entranceOpen(q,o)||signDown(q,o);
  case 'wire':{
   const all=packState(s,q);
   const pack=all.find(a=>!q.wired.has(a.seed)&&dist(a,o.at)<=(o.r||3.5));
   if(!pack){
    if(all.length>=18)q.hint='Pack rack full. Restart from the pause menu.';
    return false;
   }
   q.wired.add(pack.seed);return true;
  }
  case 'blast':{
   const all=packState(s,q);
   if(extra.burst&&!all.some(a=>extra.burst.includes(a.seed))){
    q.wired.clear();q.packs.clear();return true;
   }
   if(press&&q.age-extra.sent>.32&&all.length){
    if(issue({tool:4,alt:true})){
     extra.burst=all.map(a=>a.seed);extra.sent=q.age;cue(q,'blast');
    }
   }
   return false;
  }
  case 'damage':{
   const total=Math.max(0,Math.floor((removed(s)-extra.base)/512));
   q.tag=total+' / '+o.amount;q.progress=Math.min(1,total/o.amount);
   return total>=o.amount;
  }
  case 'lift':{
   const hand=held(s);
   if(hand&&s.carrying&&q.lift?.seed===hand.seed&&q.lift.lock){
    q.grip=hand.seed;q.releaseAt=null;return true;
   }
   if(s.carrying&&q.age>1.1&&!hand)q.hint='Release, then hold on the marked object.';
   if(hand&&!q.lift?.lock)q.hint='Release. Aim at the marked load and hold.';
   if(q.age>Math.min(16,Math.max(7,q.limit*.24))&&!s.carrying&&!hand&&q.lift){
    // Replace a missing prop with a real, aimed breach at its destination.
    const next=q.mission.steps[q.step+1];
    if(next?.kind==='throw')redirect(s,q,{...next,kind:'scan',goal:'Mark a new breach',hold:1},'Load lost · Mark a breach');
   }
   return false;
  }
  case 'throw':{
   const last=s.status?.last;
   if(last&&last.owner===s.owner&&last.i!==extra.last&&last.seed===q.grip&&last.at&&between(last.at,o.at)<=(o.r||6))return true;
   if(!s.carrying&&!held(s)&&q.age>.35&&(q.releaseAt==null||q.activeTime-q.releaseAt>1.9)){
    redirect(s,q,{...o,kind:'hit',goal:'Breach the target by rocket',hint:'Your load is gone. Use a rocket on the same target.'},'Load lost · Rocket ready');
   }
   return false;
  }
  case 'switch':case 'special':{
   if(check.done)return true;
   q.tag=check.tag||'';q.progress=check.progress||0;
   const grace=o.test==='flooded'&&s.status?.tide?.age<18;
   const fallback=Math.min(30,Math.max(8,q.limit*.28));
   if(o.fallback&&!grace&&(check.blocked&&q.age>.36||q.age>fallback)){
    redirect(s,q,o.fallback,'Route changed · Backup plan');
    return false;
   }
   if(o.action&&press&&q.age-extra.sent>(o.action==='gold'?.13:.28)){
    if(q.lock||o.action==='craneFire'){
     if(specialAction(s,q,o,issue)){extra.sent=q.age;cue(q,'arm');}
    }else flash(q,'Face the marker · Use Focus');
   }
   return false;
  }
 }
 return false;
}
