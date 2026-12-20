// Outbreak injuryView.js and score.js. The room snapshot supplies the
// injury clock, so pausing freezes the wound, the pulse and the HP strip.
const duration=.43,lifetime=.92,criticalHp=28;
const empty=()=>({at:-1,angle:0,contact:false});

// The writer pays PRECISION before a killed bloater can explode, and
// credits a collapse just before incrementing kills. Waiting for the HUD
// or the end of the step would test HP after the next bite or regen tick.
const watched=new WeakMap();
export function watchSecondWind(w,p,notify){
 if(watched.get(p)===w)return;
 watched.set(p,w);
 let kind=p.awardKind;
 Object.defineProperty(p,'awardKind',{
  configurable:true,enumerable:true,
  get(){return kind;},
  set(value){
   kind=value;
   if(!(p.hp>0&&p.hp<25&&Number.isFinite(p.hp))||w.phase!=='playing'||p.away||p.flightOwner||p.bloomTicks)return;
   const precision=value===2&&p.killAt===w.time&&p.hitAt===w.time;
   const crush=value===1&&p.crushAt===w.time&&p.crushLife===p.respawn&&p.crushWave===w.wave;
   if(!precision&&!crush)return;
   const kill=p.kills+Number(crush);
   if(!Number.isSafeInteger(kill)||kill<=0||p.secondWind?.kill===kill)return;
   const hp=Math.min(p.maxHp??100,p.hp+20);
   if(!(hp>p.hp&&Number.isSafeInteger(w.frame)&&Number.isFinite(w.time)))return;
   const wind={seed:w.seed,owner:p.id,life:p.respawn,frame:w.frame,heal:hp-p.hp,kill};
   p.hp=hp;
   p.secondWind=wind;
   notify?.(w,p,wind);
  }
 });
}

// Count room ticks so pause and float32 checkpoint rounding cannot
// consume or extend the 2.5 seconds. Re-earning it replaces the timer.
export function secondWind(w,p,wind=p?.secondWind){
 if(wind&&w&&p&&wind.seed===w.seed&&wind.owner===p.id&&wind.life===p.respawn&&
    p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&w.phase!=='lost'&&
    w.frame>=wind.frame&&w.frame-wind.frame<50)return wind;
}

export function injuryState(){
 return {hits:Array.from({length:4},empty),index:0,until:0,visible:0};
}

// Match the score's two muted strings. Keep the current beat in phase
// when a regeneration tick changes the interval of the next one.
function pressure(v,time,hp){
 if(v.nextBeat==null)v.nextBeat=time;
 if(time>=v.nextBeat){
  const period=.53+.012*hp;
  v.beat=time-(time-v.nextBeat)%period;
  v.nextBeat=v.beat+period;
  v.echo=.125+.002*hp;
 }
 const t=time-v.beat;
 const first=Math.max(0,1-((t-.065)/.065)**2);
 const second=Math.max(0,1-((t-v.echo-.08)/.095)**2);
 return .28+(.23-.004*hp)*(first*first+.62*second*second);
}

function remember(v,q,p,age,tick){
 // A bloater is usually gone by the time the host sends its explosion.
 // Only a burst or charge from this enemy on this tick is a valid fallback.
 let a=q.enemies?.find(e=>e.id===p.attacker),rise=0;
 if(!a)for(let i=(q.events?.length||0)-1;i>=0;i--){
  const e=q.events[i],at=Math.round(e.at*20);
  if(at<tick)break;
  if(at===tick&&e.mat===p.attacker&&(e.kind===121||e.kind===122)){a=e;rise=.95;break;}
 }
 if(!a)return;
 const dx=a.x-p.x,dz=p.z-a.z,dy=(a.y||0)-(p.y||0)-rise;
 if(!(dx*dx+dz*dz>0))return;
 const angle=Math.atan2(dx,dz);
 // Replace on contact instead of comparing the same pairs every draw.
 // A third overlapping impact cannot uncover an older, displaced one.
 for(const old of v.hits)if(old.at>=0&&Math.cos(old.angle-angle)>.75)old.at=-1;
 const hit=v.hits[v.index++%4];
 hit.at=q.time-age;
 hit.tick=tick;
 hit.angle=angle;
 hit.contact=dx*dx+dy*dy+dz*dz<=2.25;
 hit.strength=Math.min(1,.62+Math.max(0,(v.health??p.hp)-p.hp)/80);
 v.until=hit.at+lifetime;
}

export function readInjury(v,q,p,age,{phone,solo,reduced}){
 const time=q.time,health=p.hp,capacity=p.maxHp||100,down=health<=0;
 const roomChanged=v.clock===undefined||v.run!==q.seed||v.player!==p.id||v.clock>time;
 const reset=roomChanged||v.life!==p.respawn;
 const critical=!down&&health<criticalHp;
 const tick=Math.round((p.hurtAt??-10)*20);
 if(reset)v.lifeFloor=roomChanged?0:Math.max(v.lifeFloor,v.hurtTick+1);
 // A writer resuming an old room can advance the cosmetic floor
 // past the displayed frame. Never replay those hits on a newer packet.
 if(q.frame<q.eventFloor)v.lifeFloor=Math.max(v.lifeFloor,q.eventFloor);
 const fresh=p.hurtAt>=0&&age>=0&&tick>=Math.max(v.lifeFloor,q.eventFloor??0);
 const damage=fresh&&p.attacker>=0&&!Object.is(p.attacker,-0)?Math.max(0,1-age/duration):0;

 if(reset||down||q.frame<q.eventFloor){
  for(const hit of v.hits)hit.at=-1;
  v.index=0;
  v.until=0;
  v.drawTime=undefined;
  v.lastHit=-Infinity;
  v.nextBeat=null;
 }
 if(down||reset||!v.health||capacity!==v.capacity){
  v.changed=v.recovered=v.restore=-Infinity;
  v.inset=null;
 }else if(health!==v.health){
  const healing=health>v.health;
  // Keep one continuous strip for a burst of hits or recovery ticks.
  if(healing!==v.gain||time-v.changed>.5)v.from=v.health;
  v.gain=healing;v.changed=time;
  v.inset="0 "+(100-100*Math.max(v.from,health)/capacity)+"% 0 "+100*Math.min(v.from,health)/capacity+"%";
  if(v.health<criticalHp&&health>=criticalHp){
   v.recovered=time;
   v.release=v.low;
   v.restore=time+1.2;
  }else if(!healing)v.restore=-Infinity;
 }
 if(critical)v.restore=-Infinity;
 const alpha=Math.max(0,Math.min(1,(v.changed+.78-time)/.32));
 const strip=alpha>0?[v.inset,alpha,v.gain]:null;
 const pulse=critical&&!reduced&&q.phase!=='break';
 if(!pulse)v.nextBeat=null;
 const low=pulse?pressure(v,time,health):critical?.28:
   (reduced?.28:v.release??.28)*Math.max(0,1-(time-v.recovered)/.35);
 v.low=low;
 let wash=low+((reduced?.4:.94)-low)*damage;

 if(roomChanged){v.downInk=0;v.riseUntil=0;}
 if(down){
  const downTime=solo?Math.max(0,(p.downUntil||0)-time):0;
  v.downInk=reduced||!downTime ? .8 : .87+.12*Math.cos(downTime*7);
  wash=v.downInk;
 }else{
  if(v.down&&v.downInk&&v.downUntil>time)v.riseUntil=time+.4;
  if(v.downInk&&!phone&&v.riseUntil>time){
   const u=Math.min(1,(v.riseUntil-time)/.4);
   wash=Math.max(wash,v.downInk*u*u*(3-2*u));
  }else v.downInk=0;
 }

 if(!down&&fresh&&tick>v.lastHit){
  v.lastHit=tick;
  if(p.attacker>0&&age<lifetime)remember(v,q,p,age,tick);
 }
 v.reduced=!!reduced;
 v.damage=damage;
 v.run=q.seed;v.player=p.id;v.life=p.respawn;v.clock=time;
 v.health=health;v.capacity=capacity;v.down=down;v.downUntil=p.downUntil;v.hurtTick=tick;
 return {wash,strip,health:v.restore>time?2:critical?1:0};
}

let strikeArt;
const ring="left:50%;top:50%;width:clamp(146px,26vh,300px);aspect-ratio:1;transform:translate(-50%,-50%) ";
// The existing bearing box carries the blood at the edge of the screen.
// Its child travels back by exactly the same distance to keep the ivory
// pointer on the original sight ring. No full-screen layer or second asset.
const stains=[];
const speck='radial-gradient(closest-side,currentColor 42%,transparent) ';
const flecks=speck+'32% 66%/3% 6% no-repeat,'+speck+'53% 77%/1.8% 3.6% no-repeat,'+
 speck+'62% 68%/5% 9% no-repeat,'+speck+'66% 73%/1.8% 2.2% no-repeat,'+
 speck+'44% 54%/12% 33% no-repeat,';
function stain(level){
 if(stains[level])return stains[level];
 const a=level/20;
 return stains[level]='color:rgb(133 2 12 / '+a*.93+');background:'+flecks+
  'radial-gradient(ellipse 50% 32% at 50% 45%,rgb(255 54 26 / '+a+'),rgb(209 4 16 / '+a*.9+') 26%,rgb(132 3 9 / '+a*.76+') 45%,transparent 98%);';
}
export function drawInjury(v,q,phone,paint){
 const {hits,index}=v;
 const time=q.time,yaw=q.yaw||0;
 // HUD draws can outnumber room steps. Do no style work at rest or
 // when another draw would move the sight ring by less than one pixel.
 // Always resample on the next room tick, even during a slow turn.
 if(v.paint===paint&&time>=v.until&&!v.visible)return;
 const width=typeof canvas==='undefined'?0:canvas.width,height=width?canvas.height:0;
 if(v.paint!==paint){v.paint=paint;v.visible=15;}
 else if(time===v.drawTime&&index===v.drawIndex&&Math.abs(yaw-v.yaw)<1/150&&v.damage===v.drawDamage&&
   phone===v.phone&&width===v.width&&height===v.height&&v.reduced===v.still)return;
 v.drawTime=time;v.drawIndex=index;v.drawDamage=v.damage;v.yaw=yaw;v.phone=phone;
 v.width=width;v.height=height;v.still=v.reduced;
 let visible=0;
 for(let n=1;n<=4&&time<v.until;n++){
  const i=(index+4-n)%4;
  const hit=hits[i],age=time-hit.at;
  // The receive floor normally covers .8 s. It gates new marks, never
  // truncates the .92 s lifetime of an already displayed strike.
  if(hit.at<0||age<0||age>=lifetime)continue;
  const direction=hit.angle+yaw,cos=Math.cos(direction);
  const front=hit.contact&&!phone?Math.max(0,Math.min(1,(cos-.55)/.41)):0;
  const clear=front*front*(3-2*front);
  if(!strikeArt){
   const svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 27'><path fill='#ff482c' stroke='#510e0b' stroke-width='2' stroke-linejoin='round' d='M2 21Q21 6 42 5L50 1 58 5Q79 6 98 21Q74 11 56 12L50 20 44 12Q26 11 2 21Z'/><path fill='#fff0c6' d='M26 10Q36 6 43 6L50 2 57 6Q64 6 74 10L56 8 50 12 44 8Z'/></svg>";
   try{strikeArt=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));}
   catch{strikeArt="data:image/svg+xml,"+encodeURIComponent(svg);}
  }
  const alpha=Math.min(1,(lifetime-age)/.7)*(visible?.55:1);
  const level=!visible&&!v.reduced&&hit.tick===v.hurtTick&&width>0&&height>0?
   Math.round(20*hit.strength*v.damage):0;
  const edge=level?Math.round(.5/Math.max(Math.abs(Math.sin(direction))/width,Math.abs(cos)/height)):0;
  const turn="rotate("+direction+"rad)";
  const offset=level?" translateY(-"+edge+"px);"+stain(level):";";
  const clearFace=clear?" translateY(calc((min(13vh, 150px) - 29vh) * "+clear+"))":"";
  paint(i,ring+turn+offset+"--turn:translateY("+edge+"px)"+clearFace+";--impact:"+alpha+';--art:url("'+strikeArt+'");');
  visible|=1<<i;
 }
 const hidden=v.visible&~visible;
 if(hidden)for(let i=0;i<4;i++)if(hidden&1<<i)paint(i);
 v.visible=visible;
}

export function releaseInjury(){
 if(strikeArt?.startsWith("blob:"))URL.revokeObjectURL(strikeArt);
 strikeArt=null;
}
let meter,word;
export function bindHurtWash(values,slot){meter=values;word=slot;}
export function showHurtWash(wash){
 if(!meter)return;
 wash=Math.fround(wash);
 if(meter[word]===wash)return;
 meter[word]=wash;
 gpu.writeBuffer(meter,word,1);
}
