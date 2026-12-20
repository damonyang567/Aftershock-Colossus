// One short-lived copy per active writer, independent of the avatar.
// The usual four-shot suit history cannot hold ten simultaneous hits.
// Keep the legacy 14-word slots intact. Blasts can also supply a pair
// of checked victim words and a separate optional glass contact check.
export const schema={radioID:'u32',map:'u8',reset:'u32',rounds:'u32[224]',shields:'u32[32]',clocks:'u32[16]'};

// The badges belong to the confirmed inventory, never the hit relay above.
// Read the same paid ranks as the counter, including a stowed Shell. Only
// the dry maps have a Relay stand. On Capsize oceanAt is a real kill time.
import {badgeOffer,wearingRelay} from './wall.js';
const ranks=['','I','II','III'],recovery=[1,2,3,5];
const street=nav=>nav?.map===2||nav?.map===101;
const ready=seconds=>seconds>0?'in '+Math.ceil(seconds*10-.0001)/10+'s':'ready';
export function badgeSummary(w,p,nav){
 const g=p.gear,dry=street(nav),offer=dry&&badgeOffer(w,p,'shell');
 const relay=dry&&wearingRelay(p)&&offer.relay;
 let line='';
 if(relay){
  // tickRelay and tickFields spend whole simulation steps together.
  const rate=w.powerOn?recovery[relay]:1;
  line='RELAY '+ranks[relay]+'   ·   Stasis '+ready(Math.ceil((p.fields&255)/rate)/20)+'   ·   '+rate+'× recovery';
  if(offer.shell)line+='\nShell '+ranks[offer.shell]+' stowed   ·   Block '+ready(g.recharge)+'   ·   '+offer.price+' pts to swap';
 }else if(g.shell){
  line='SHELL '+ranks[g.shell]+'   ·   Block '+ready(g.recharge);
  if(offer?.relay)line+='\nRelay '+ranks[offer.relay]+' stowed   ·   '+badgeOffer(w,p,'relay').price+' pts to swap';
  if(nav?.solo&&w.powerOn&&p.beatThrough>=w.wave)
   line+='\nBackbeat through wave '+p.beatThrough+'   ·   '+(p.beatTicks?'Jump near 2 now':'Block, then jump near 2');
 }else if(dry&&w.powerOn)line='Shell blocks a hit. Relay recharges Stasis faster.';
 if(!w.powerOn&&nav?.solo&&!w.enemies?.some(e=>e.kind===6&&e.hp>0))
  line+=(line?'\n':'')+'Power off   ·   Draw up to 4 walkers close. Flip the switch during a wave to stun them.';
 return line;
}

// Outbreak shops.absorb (post tick 4) and badgeMoves.answer (pulse).
// Only crossings on this life can make sound. A repeated bank, upgrade,
// stowed badge or first snapshot after a pause must stay quiet.
export function badgeCues(){
 let cooling=0;
 return (w,p,nav,tone,previous,frame)=>{
  const g=p.gear;
  const worn=g?.shell?1:w.powerOn&&street(nav)&&wearingRelay(p)?2:0;
  const prior=cooling;
  cooling=worn===1&&g.recharge>0?1:worn===2&&(p.fields&255)?2:0;
  if(previous<0||frame<=previous||!worn||!p.hp||p.away||p.flightOwner)return;
  const floor=Math.max(previous+1,frame-7,w.eventFloor||0);
  if(worn===1){
   const flash=nav?.solo&&nav.beatFlash;
   const beat=flash&&flash.seed===w.seed?Math.round(flash.at*20):-1;
   if(beat>=floor&&beat<=frame){
    tone('sine',240,850,.45,.33);
    tone('noise',0,0,.52,.38,.015,2300);
    return;
   }
   const hit=Math.round(p.hurtAt*20);
   if(hit>=floor&&hit<=frame&&(p.attacker<0||Object.is(p.attacker,-0))){
    tone('noise',0,0,.055,.24,0,3900);
    tone('triangle',814,254,.096,.125);
    return;
   }
  }
  // A quiet answer at the end of the worn badge's actual cooldown.
  if(prior===worn&&!cooling&&frame>=floor&&w.phase==='playing'){
   const hz=worn===1?494:659;
   tone('sine',hz*.985,hz,.29,.095,0,2350);
  }
 };
}
