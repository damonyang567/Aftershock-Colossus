import {dress,write} from './kept.js';
import {keyHints,slingLoad} from './bindings.js';
import {pad,glyph} from './pad.js';
import {trainHint} from './padHud.js';
// Job strip and impact callouts. Every distance, mass and arrival cue
// is read from this run. The screen clock only times the animation.
import {brow} from './rounds.js';
import {zombiesFor} from './entry.js';
import {sight} from './dropSight.js';
import {state as s} from '../state.js';
const off="display:none;pointer-events:none;";
const abs="position:absolute;pointer-events:none;";
const gold="#ffd35e",white="#fffaf1",ink="#0b1319",mint="#9bffcb";
const shade="text-shadow:0 2px 4px #000a;";
const bold="font-weight:800;font-family:sans-serif;";
const mono="font:700 12px monospace;letter-spacing:1px;";
function label(text,style,children=null){
 const q={style};
 if(text)q.text=text;
 if(children)q.children=children;
 return spawn(q);
}
const chapter=label(" ",mono),head=label(" ",bold),sub=label(" ",bold);
const dot=label("",off),zone=label("",off);
const meter=label("",off,[zone,dot]);
const card=label("",off,[chapter,head,sub,meter]);
const outcome=label(" ",off);
let fresh=null,at=-100,active=false,prior=-1,banked=0;
function showResult(text,color){
 write(outcome,text);at=time.now;dress(outcome,off);fresh=color;
}
const commas=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,",");
export function mission(ui,phone,small,wide){
 const q=s.status,train=q?.rail,now=time.now,compact=phone||small;
 if(prior!==s.resetTick){
  prior=s.resetTick;fresh=null;at=-100;s.lastHitID=-1;banked=0;
 }
 const waiting=s.onboard&&s.padFlightLost||s.driving&&s.padTrafficLost;
 if(!ui||!q||s.zombies||typeof room!=='undefined'&&zombiesFor(room?.name)||
    waiting||wide&&!s.onboard||s.scan||s.showStats||s.reset||s.syncing||s.north>=0||s.station>=0){
  if(active){dress(card,off);dress(outcome,off);active=false;}
  return;
 }
 active=true;
 let cap='',title='',hint='',controllerHint='',tone=gold,track=false,accent=white;
 if(s.airRun&&!compact){
  const r=s.airRun;
  cap="ROCKET JUMP     /     "+Math.round(r.speed*3.6)+" km/h";
  title=r.land?r.d.toFixed(1)+" m across":r.peak.toFixed(1)+" m up";
  hint=r.land?"Cleared "+r.peak.toFixed(1)+" m":phone?"Steer and hold HOOK to swing.":"WASD   Steer    ·    V   Grab a ledge";
  tone=mint;
 }else if(s.hitch&&!compact){
  const t=s.hitch;
  cap="HITCH     /     "+commas(t.kg)+" kg";
  title=t.live?Math.round(s.hookSpeed*3.6)+" km/h":"Harness locked";
  const armed=slingLoad(s)?.armed;
  hint=t.live?"Hold through impact or let go to coast.":armed?"Charge set. Ride it through the wall.":"Let go early to swing off the line.";
  tone=mint;
 }else if(s.hitchRun&&!compact){
  const t=s.hitchRun;
  cap="HITCH     /     "+Math.round(t.peak*3.6)+" km/h";
  title=t.d.toFixed(1)+" m";
  hint=s.hookSpeed>5?(phone?"Hold HOOK to catch a ledge.":"Catch a ledge with V."):(phone?"Hold LIFT to lift another car.":"Hold Z to lift another car.");tone=mint;
 }else if(s.driving&&s.driveVehicle){
  cap=s.driveVehicle.dozer?"D-21    /    "+s.driveVehicle.armour+(s.driveVehicle.armour===1?" PLATE":" PLATES"):s.driveVehicle.name.toUpperCase()+"    /    KING STREET";
  title=Math.round(s.driveVehicle.speed*3.6)+" km/h";
  hint=s.driveVehicle.dozer?(s.driveVehicle.ram?"Ram   "+(s.driveVehicle.ram/60).toFixed(1)+" s":s.driveVehicle.contact?"Blade under load":"Ram ready"):"Shift    Full throttle";tone=s.driveVehicle.dozer?gold:mint;
 }else if(s.onboard&&q.bird){
  const load=q.rig?.lift,p=q.fall,route=q.freight;
  const receipt=q.last?.airmail&&q.last.owner===s.owner&&q.last.seed===s.lastHitID&&time.now-at<3.84?q.last:null;
  const command=phone?(load?"DROP":"HOOK"):"Right-click";
  const target=!s.hoistWait&&sight(load,compact,phone);
  const alt=Math.round(q.bird.y);
  cap="RESCUE 41    /    "+alt+" M";
  title=(q.bird.speed<.53?0:Math.round(q.bird.speed*3.6))+" km/h";
  hint=command+"   Cast a cable";tone=mint;
  if(load){
   cap="AIR MAIL    /    "+(route?.stops.length||0)+" OF 3";
   title=load.free?commas(load.mass)+" kg    ·    "+Math.round(3.6*load.speed)+" km/h":"Pulling "+load.name.toLowerCase();
   hint=phone?"Drop on a building":command+"   Drop on a building";
   if(target?.good){hint=command+"   "+target.name;tone=mint;}
   else if(target?.paid)hint=target.name+"   ·   Already paid";
   else if(!load.hauling)hint+="   ·   "+Math.round(load.force/1000)+" kN";
   if(load.force>96000)hint="CABLE STRAIN    /    "+Math.round(load.force/1000)+" kN";
   tone=load.force>96000?"#ff9b72":target?.good?mint:gold;
  }else if(p?.owner===s.owner){
   title=Math.round(p.speed*3.6)+" km/h";hint="Airborne    ·    "+Math.max(0,Math.round(p.y))+" m";
  }else if(s.airTarget){
   title=s.airQueued?"Hoist armed":route?"Next pickup":"Air Mail";
   hint=s.airQueued?"Clearing the roof":command+"   Lift the "+s.airTarget[3].toLowerCase();
  }else if(receipt){
   cap=(receipt.pay?"DELIVERED":"IMPACT")+"   /   "+receipt.site.toUpperCase();
   title=receipt.pay?"+$"+commas(receipt.pay):Math.round(3.6*receipt.speed)+" km/h";
   tone=receipt.pay?mint:gold;
   hint=receipt.pay?commas(receipt.kg)+" kg    ·    "+Math.round(3.6*receipt.speed)+" km/h":commas(receipt.work/1000)+" kJ   ·   Aim for a new building";
  }else if(route?.stops.length){
   const n=route.stops.length;
   cap=n===3?"AIR MAIL    /    COMPLETE":"AIR MAIL    /    "+n+" OF 3";
   title="$"+commas(route.total);
   hint=n===3?(phone?"EXIT   Eject":"E   Eject    ·    U   Money train"):(phone?"NEXT":"Q")+"   Find another car";
   tone=n===3?mint:gold;
  }
  if(s.airNoticeTill>time.now&&s.airNotice&&!p)hint=s.airNotice;
  if(!load&&!p&&!s.airTarget&&!receipt&&route?.stops.length===3){
   if(pad.active)controllerHint=glyph('X')+' Eject to choose another job';
  }else if(s.hoistWait)hint=s.hoistWait;
  else if(load&&load.owner!==s.owner)hint='Hoist in use';
  else if(s.airQueued)controllerHint=(pad.active?glyph('LT'):phone?'STOP':'Right-click')+' Cancel before lift';
 }else if(s.rail>=0&&train){
  controllerHint=trainHint(s);
  cap="Nº 603     /     MONEY TRAIN";
  if(train.gold==null||train.gold&&!train.cases||!train.gold&&!train.phase){
   title="Money Train";hint="Waiting for train…";
  }else if(train.gold){
   const n=train.collected;
   cap="CREW TAKE   /   "+n+" OF 6";
   title=n?"$"+commas(train.score):"Steal the gold";
   tone=n?mint:gold;
   if(train.cases.length){
    hint=train.collecting?"Keep the gold in sight":phone?"USE    Pull in the gold":"E    Pull the gold out of the wreck";
   }else if(n===6){
    cap="CLEAN SWEEP   /   6 OF 6";
    hint=phone?"Take it to North Pier":"L    Next stop, North Pier";
   }else{
    hint=(n?"":"Vault destroyed   ·   ")+"Another train next round";
   }
   if(train.score>banked){
    showResult("+$"+commas(train.score-banked)+"     /     "+(n===6?"CLEAN SWEEP":"BANKED"),mint);
    banked=train.score;
   }
  }else if(train.phase===2){
   title="Train got away";
   hint=phone?"Call it back from the field kit":"U   Send it back";
  }else if(train.down){
   title="Finish the job";
   hint=train.phase===3?(phone?"Sling the gold car off the rails":"Hold G    Pull the gold car down"):"Bring the black and gold car down.";
  }else{
   title="Drop the gold car";
   const x=train.goldX,hot=x> -3.3&&x<12.64;
   const approaching=train.velocity>=0?x< -3.3:x>12.64;
   track=true;tone=hot?mint:gold;
   hint=hot?(phone?"Blast now!":"K    BLOW IT NOW"):approaching?"Wait for the gold car…":"Take out the next red pier";
   accent=hot?mint:white;
  }
 }else if(s.map===0&&!s.fly&&train?.phase){
  const n=train.collected,pooled=train.score;
  cap="KING ST   /   CREW";
  if(train.gold){
   title=n?"$"+commas(pooled):"Vault open";
   tone=n?mint:gold;
   hint=!train.cases?"Waiting for train…":train.cases.length?(phone?"Money train   ·   Grab the gold":"U   Join the heist at the wreck"):
    (phone?"Field kit   ·   Tower":"L   North Pier");
  }else if(train.phase===2){
   title="Train got away";hint=phone?"Money train   ·   Call it back":"U   Call the train back";
  }else{
   title=train.down?"Train off the rails":"Train in motion";
   hint=phone?"Field kit   ·   Money train":"U   Join the crew at the bridge";
  }
 }else if(!compact&&s.map===0&&!s.fly&&s.tool===9){
  const arm=slingLoad(s);
  const result=q.last?.owner===s.owner?q.last.volley:null;
  const won=q.cab;
  cap=won?"KING ST     /     DIRECT HIT":"KING ST     /     01";
  title=won?"Cab delivered":"Catch a cab";
  const inFlight=s.thrownAt!=null&&time.now-s.thrownAt<.78;
  hint=won?"U   Intercept the money train":inFlight?"Airborne":
   phone||s.carrying?"Throw a yellow cab into the Meridian.":"Hold Z to lift a cab. Release to hit the hotel.";
  if(won)tone=mint;
  if(arm?.cars){
   cap="MOTORCADE     /     "+commas(arm.payload)+" kg";
   title=arm.cars+(arm.cars===1?" car":" cars")+" ready";
   hint=arm.cars===5?"Full rack. Aim across the hotel.":"Face traffic to pull in more cars.";
   tone=arm.cars===5?mint:gold;
  }else if(result&&(s.lastHitID!==q.last.seed||time.now-at<2.75)){
   cap="MOTORCADE     /     "+commas(result.kg)+" kg";
   title=result.hits+" of "+result.total+" impacts";
   hint=result.hotel?result.hotel+" hit the Meridian":phone?"Hold CARS for another volley.":"Hold Shift + Z for another volley.";
   tone=result.hotel?mint:gold;
  }
 }
 if(q.last&&q.last.seed!==s.lastHitID){
  s.lastHitID=q.last.seed;
  if(q.last.owner===s.owner){
   const p=q.last;
   if(p.volley)showResult(p.site.toUpperCase()+"     /     "+(p.volley.energy/1e6).toFixed(2)+" MJ",mint);
   else if(p.airmail&&p.pay)showResult((p.stops===3?"AIR MAIL COMPLETE":p.stops+" OF 3")+"    /    "+Math.round(p.d)+" m    ·    "+commas(p.work/1000)+" kJ",mint);
   else showResult(p.site.toUpperCase()+"     /     "+commas(p.kg)+" kg    ·    "+Math.round(3.6*p.speed)+" km/h",gold);
  }
 }
 if(train&&s.rail<0)banked=train.score;
 const x=compact?16:32,y=brow()+(phone?(s.onboard?11:163):compact?20:32);
 if(title){
  dress(card,abs+"left:"+x+"px;top:calc(env(safe-area-inset-top) + "+y+"px);display:flex;flex-direction:column;gap:5px;align-items:flex-start;padding:"+(compact?"10px 13px":"13px 19px 15px 16px")+";border-left:3px solid "+tone+";border-radius:0 5px 5px 0;background:linear-gradient(108deg,#0b121bf5,#0b121baf);");
  dress(chapter,mono+"font-size:"+(compact?10:12)+"px;color:"+tone+";");write(chapter,cap);
  dress(head,bold+"font-size:"+(compact?19:25)+"px;letter-spacing:-.5px;color:"+white+";");write(head,title);
  dress(sub,"font:600 "+(compact&&!pad.active?12:14)+"px sans-serif;color:"+accent+";"+shade);write(sub,controllerHint||keyHints(hint));
  if(track){
   const pos=100*Math.max(0,Math.min(1,(train.goldX+50)/112));
   dress(meter,"position:relative;height:6px;margin-top:6px;width:"+(compact?165:214)+"px;background:#ffffff3c;");
   dress(zone,abs+"height:6px;left:41.7%;width:14.2%;background:"+mint+";");
   dress(dot,abs+"height:14px;top:-4px;left:"+pos+"%;width:4px;background:"+gold+";box-shadow:0 0 3px #000d;");
  }else dress(meter,off);
 }else dress(card,off);
 const t=time.now-at;
 dress(outcome,!fresh||t>2.14||compact?off:abs+"left:50%;transform:translateX(-50%);bottom:"+(s.tool===9?129:154)+"px;"+mono+"font-size:14px;background:#101922df;padding:9px 14px;border-radius:4px;color:"+fresh+";opacity:"+Math.min(1,(2.14-t)/.44)+";");
}
