// Outbreak v3 afterglow.js. Keep the meter, reach and prices in step
// with the host. The three local fixtures share the same service terms.
export const radius=6.5,reach=2.8,price=3500,duration=6,recharge=24;
export const coolTicks=recharge*20;
export function lamp(name,p,yaw){
 const center=[p[0]+3.25*Math.sin(yaw),p[1]+3.25*Math.cos(yaw)];
 return {name,p,center,radius,yaw};
}
const pts=n=>n?n+' PTS':'FREE';
// The sign splits on the dot. Leave its lower row for the timer or
// price. The fixture and committed activation pick the same voice on
// every client, without changing the lettering between whole seconds.
const whispers=['I HOLD THEM','NO ONE BLINKS','THE DEAD WAIT','THEY HEAR YOU'];
export function lampQuote(w,i){
 const word=w.afterglow?.[i]||0,clicks=word&3,ticks=word>>>2&1023;
 const active=Math.max(0,ticks-coolTicks)/20,cooldown=active?0:ticks/20;
 const owned=clicks>0;
 let action,detail,cost=0;
 if(!w.powerOn){
  action='POWER OFF';detail='RESTORE POWER · AT LANDING';
 }else if(!owned){
  action='BUY';cost=price;detail='1 FREE DAZZLE · '+duration+'s STUN';
 }else if(active){
  action='ACTIVE';
  const voice=active<=1?'THEY STIR':whispers[(i+(word>>>16)-1)&3];
  detail=voice+' · '+Math.ceil(active)+'s';
 }else if(cooldown){
  action='COOLING';detail='RECHARGING · '+Math.ceil(cooldown)+'s';
 }else{
  action='DAZZLE';
  if(clicks>1)cost=1000+100*Math.min(14,Math.max(0,Math.floor((w.wave-8)/2)));
  detail=duration+'s DAZZLE · '+pts(cost);
 }
 return {action,price:cost,owned,active,cooldown,detail};
}
export function lampLabel(site,q){
 if(q.action==='BUY')return 'BUY '+site.name+' · '+q.detail+' · '+pts(q.price);
 return site.name+' · '+q.detail;
}
