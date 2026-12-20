// All field interactions share the ordinary Use edge. An empty viewed
// slot and no modifier separate them from every weapon or wall purchase.
import {boardChoice} from './boards.js';
import {cutChoice,useCut} from './garden.js';
import {lastChoice,useLastCall} from './lastCall.js';
import {finaleAvailable,useFinale} from './finale.js';
import {paradeToken,useParade} from './parade.js';
import {cutPrice} from './sourceCuts.js';
import {callPrice} from './collectFeedback.js';
import {garageAmmoNear} from './garageAmmo.js';

function ready(w,p,nav){
 // A blocked crate still owns the prompt. Its neutral shop code (7)
 // must not turn a press on FULL or LOCKED into a field transaction.
 return nav&&!nav.soloPaused&&!nav.awaitingStart&&p?.hp>0&&!p.away&&!p.flightOwner&&
  !p.bloomTicks&&!p.gear?.cycle&&!p.gear?.edgeMaskHi&&(w?.phase==='playing'||w?.phase==='break')&&
  !(Math.fround(p.knifeUntil)>Math.fround(w.time))&&!garageAmmoNear(nav,p);
}
export function fieldChoice(w,p,nav){
 if(!ready(w,p,nav))return 0;
 // Match the HUD's disabled price quotes at the instant of the press.
 // A kill credited in transit must not turn "Need more" into a debit.
 const cut=cutChoice(w,p,nav);
 if(cut)return p.points>=cutPrice?cut:0;
 const call=lastChoice(w,p,nav);
 if(call)return call===2&&w.lastCall?.stage==='done'&&p.points<callPrice(w)?0:call;
 if(w.lastCall?.stage==='done'&&finaleAvailable(w,p,nav))return 7;
 return boardChoice(w,p,nav)||(paradeToken(w,p,nav)?4:0);
}
export function fieldRequest(input){
 const n=input.choice;
 return input.viewed===-1&&!input.keep&&(n===1||n===2||n===3||n===4||n===6||n===7);
}
export function useField(w,p,nav,input,ctx){
 if(!input?.usePressed||input.knife||input.stale||input.unconfirmed||input.service||input.powerRequest||!fieldRequest(input))return false;
 const n=input.choice;
 // Plain 4 belongs to the shared repair hold, advanced once per tick.
 if(n===4&&!input.paradeTag||!ready(w,p,nav))return false;
 // Each handler rechecks its own target on the writer's actual floor.
 // Probe only the higher-priority prompts before handing it the edge.
 if(n===1||n===3)return useCut(w,p,nav,input,ctx);
 if(cutChoice(w,p,nav))return false;
 if(n===2||n===6)return useLastCall(w,p,nav,input);
 if(lastChoice(w,p,nav))return false;
 if(n===7)return useFinale(w,p,nav,input,ctx);
 return !finaleAvailable(w,p,nav)&&!boardChoice(w,p,nav)&&useParade(w,p,nav,input);
}
