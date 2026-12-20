// The alarm belongs to a parked car's wiring. The room records a
// switch time and a bodywork index, never another set of transforms.
// Taking the car or cutting the body disconnects its parking circuit.
export function armParking(w){
 const cars=[],fit=w.solver.site.finishes||[];
 for(const n of w.state.cars){
  if(n.drive.truck)continue;
  const [x,,z]=n.drive.origin;
  for(let j=0;j<Math.min(fit.length,512);j+=16){
   if(fit[j]!==x||fit[j+1]!==z)continue;
   cars.push({n,x,z,slot:j/16,until:-1});break;
  }
 }
 w.state.parking={cars,live:[],offset:0};
}
const period=slot=>38+(slot*19%9);
const pulses=slot=>4+(slot%2);
const intact=c=>!c.n.loose&&!c.n.stamp;
export function disturbParking(w){
 const p=w.state.parking;if(!p)return;
 const s=w.solver,live=p.live,tick=w.tick+p.offset;
 for(let j=live.length-1;j>=0;j--){
  const c=live[j];
  if(tick>=c.end||!intact(c))live.splice(j,1);
 }
 if(live.length>=2)return;
 for(let j=s.effectStart;j<s.effects.length;j++){
  const e=s.effects[j];
  if(e.k!==1&&e.k!==21&&e.k!==10)continue;
  const reach=Math.min(32,8.5+8*e.p);
  // The shock reaches the two closest intact parked vehicles first.
  // A chain reaction never stacks a street's worth of horns.
  while(live.length<2){
   let hit=null,best=reach*reach;
   for(const c of p.cars){
    if(c.until>tick||!intact(c))continue;
    const d=(c.x-e.x)**2+(c.z-e.z)**2+(.76-e.y)**2;
    if(d<best){best=d;hit=c;}
   }
   if(!hit)break;
   const k=hit.slot;
   const delay=Math.ceil(Math.sqrt(best)*60/343)+9+(k*13%17);
   hit.at=tick+delay;hit.end=hit.at+pulses(k)*period(k);
   hit.until=hit.end+720;live.push(hit);
  }
  if(live.length===2)break;
 }
}
export function parkedStatus(w){
 const live=w.state.parking?.live;
 if(!live?.length)return null;
 // A fresh value belongs to this snapshot alone. Old film frames must
 // not change when the circuit is cut or armed for another incident.
 const a=[];
 for(const c of live)if(intact(c))a.push(c.slot,c.at);
 return a.length?a:null;
}
export function signalAge(slot,start,tick){
 const age=tick-start;
 return age>=0&&age<period(slot)*pulses(slot)?age:-1;
}
export function hornBeat(slot,start,tick){
 const age=signalAge(slot,start,tick);
 if(age<0)return -1;
 const j=Math.floor(age/period(slot));
 // Two short pulses, a pause, and a final chirp, never a steady wail.
 return (j<2||j===3)&&age-j*period(slot)<6?j:-1;
}
function bulb(slot,start,tick){
 const age=signalAge(slot,start,tick);
 if(age<0)return 0;
 const t=age%period(slot),release=period(slot)*.395;
 // Filament rise, capacitor hold and a slower cooling tail. End at
 // exactly zero so the parked lights need no idle buffer uploads.
 if(t<2.5)return 1-(1-t/2.5)**2;
 if(t<release)return 1;
 const tail=Math.max(0,1-(t-release)/7);
 return tail*tail*tail;
}
export function lampsAt(list,tick,table,at){
 if(!list&&!table[at]&&!table[at+2])return 0;
 let result=0;
 for(let i=0;i<4;i+=2){
  const slot=list?.[i]??-1;
  const x=slot<0?0:Math.fround(bulb(slot,list[i+1],tick));
  const mark=x>0?slot+1:0,j=at+i;
  if(table[j]!==mark||table[j+1]!==x){
   // Keep the real filament continuous. Revisit cached reflections only
   // when it crosses half power or a lit vehicle changes slots.
   if((table[j+1]>.5)!==(x>.5)||(x>.5&&table[j]!==mark))result=2;
   table[j]=mark;table[j+1]=x;result|=1;
  }
 }
 return result;
}
