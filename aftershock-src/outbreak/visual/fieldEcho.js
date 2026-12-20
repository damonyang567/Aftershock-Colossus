// The guest can start its own arm motion, two sounds and wire circle.
// No projectile, cooldown, hit, ice or structural edit is speculative.
import {valid} from '../control.js';
import {canToss} from '../combat/fieldItems.js';
function ready(s,w,p){
 const g=p?.gear;
 return g&&p.hp>0&&!p.away&&!p.flightOwner&&!p.rescueAt&&!g.cycle&&!g.edgeMaskHi&&
  !g.reload&&!g.post&&!p.bloomTicks&&!(p.knifeUntil>w.time)&&!(s.zKnifeLeft>0)&&
  w.phase!=='lost'&&!s.zExit&&!s.zChartLock&&!s.zChartHeld&&!s.hidden&&!s.zNoLanding&&
  !s.syncing&&!s.loading&&!s.playing&&!s.pendingReset;
}
export function fieldPress(s,crew,input,tick,p){
 const previous=s.zFieldEcho;
 if(previous?.toss&&(input.swap||input.slot>=0||input.knife||input.reload))previous.toss.cut=true;
 if(!(input.grenade||input.stasis)||crew.isHost||crew.solo||!crew.source||
    tick-crew.received>21&&!(tick<=crew.feedbackUntil)||crew.received>tick+18||input.fire||input.pressed||input.use||
    input.usePressed||input.knife||input.reload||input.swap||input.slot>=0)return;
 const w=crew.world,h=crew.control?.['outbreak/control'];
 if(!w||!ready(s,w,p)||!h||!valid(h)||h.stamp!==tick||h.retired||h.joined!==crew.joined||
    p.id!==crew.id||h.id!==p.id||p.seat!==crew.owner||h.seat!==p.seat||h.respawn!==p.respawn||
    h.reset!==crew.reset||h.heat!==crew.heat||h.fields!==crew.fields||p.edges!==h.edges)return;
 // A coalesced second tap must not restart the first. The host still
 // acknowledges each counter, even if a cooldown or a wall rejects it.
 const low=h.fields&15,high=h.fields>>>4;
 const pulse=input.stasis&&previous?.pulse?.count!==low&&!(p.fields&255)&&((low-(p.fields>>>16))&15)===1;
 const toss=input.grenade&&previous?.toss?.count!==high&&!(p.fields&65280)&&((high-(p.fields>>>20))&15)===1&&canToss(crew.nav,h);
 if(!pulse&&!toss)return;
 const echo=previous&&previous.seed===w.seed&&previous.id===p.id&&previous.seat===p.seat&&previous.life===p.respawn?
  previous:(s.zFieldEcho={seed:w.seed,id:p.id,seat:p.seat,life:p.respawn});
 const at=time.now,before=w.event,frame=w.frame;
 if(pulse)echo.pulse={at,before,frame,count:low,x:h.x,y:h.y+h.eye-.65,z:h.z};
 if(toss)echo.toss={at,before,frame,count:high,slot:p.gear.slot,gun:p.gear['g'+p.gear.slot]};
}
function update(s,w,p,e,throwing,sound){
 if(!e)return;
 const age=time.now-e.at;
 if(!(age>=0&&age<2.25)||w.frame<e.frame)return;
 const shift=throwing?8:0,cd=p.fields>>>shift&255;
 const accepted=((p.fields>>>(throwing?20:16))-e.count&15)<8;
 if(accepted&&!cd)return;
 if(!ready(s,w,p)||throwing&&(p.gear.slot!==e.slot||p.gear['g'+e.slot]!==e.gun))e.cut=true;
 // Only the receipt for this player's own press can suppress its
 // sound. Never silence another survivor, even on the same frame.
 if(accepted&&!e.seq&&w.event!==e.before){
  const kind=throwing?139:138;
  for(const a of w.events)if(a.seq>e.before&&a.kind===kind&&a.owner===p.id){
   e.seq=a.seq;break;
  }
 }
 if(!e.started){
  if(e.cut||accepted||age>.1)return;
  e.started=true;
  e.heard=s.sound&&sound(s,throwing?'throw':'stasis',null,0)!==false;
 }
 e.show=!e.cut&&age<(throwing?.32:.45);
 return e;
}
export function fieldFrame(s,w,p,sound){
 const q=s.zFieldEcho;
 if(!q)return;
 if(!w||!p||w.seed!==q.seed||w.localId!==q.id||p.id!==q.id||p.seat!==q.seat||p.respawn!==q.life){s.zFieldEcho=null;return;}
 q.pulse=update(s,w,p,q.pulse,false,sound);
 q.toss=update(s,w,p,q.toss,true,sound);
 if(!q.pulse&&!q.toss){s.zFieldEcho=null;return;}
 return q.pulse;
}
export function fieldHeard(s,event){
 const q=s.zFieldEcho;
 if(!q||event.owner!==q.id||event.kind===140)return false;
 const e=event.kind===138?q.pulse:q.toss;
 return !!e?.heard&&e.seq===event.seq;
}
