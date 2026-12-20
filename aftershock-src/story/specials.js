// Read the same snapshots that drive the world's lights, water and vehicles.
// A press requests an action. Only a physical result can complete the step.
import {powered} from '../games/risers.js';
import {localLevel,inlet} from '../games/tideTable.js';
import {address} from '../games/floodplain.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const flag=done=>({done:!!done});
const blocked=()=>({done:false,blocked:true});
const volume=n=>Math.floor(n)+' L';
function meter(value,goal,tag){
 if(!Number.isFinite(value)||!Number.isFinite(goal)||!(goal>0))return flag(false);
 return {done:value>=goal,progress:clamp(value/goal),tag};
}

function inundation(tide,step){
 if(!tide?.routed||!(tide.age>=0))return flag(false);
 const [x,,z]=step.at,i=address(x,z);
 // On land the water must have found a physical path around walls.
 // In the channel the solver uses a continuous wave instead of cells.
 if(i>=0&&!inlet[i])return {done:false,progress:0,tag:'DRY'};
 const level=localLevel(x,z,tide.age);
 return meter(level,step.level??1.7,Math.max(0,level).toFixed(1)+' M');
}

// Check the live feed even when the current goal is movement or a scan. If
// the warning already went out, only the trip back to the recording changes.
// The caller installs the new route on this attempt, leaving the level intact.
export function broadcastRecovery(s,q){
 const m=q.mission;
 if(m?.id!==64||!m.backup?.length||q.flags?.backup||!s.status)return null;
 const [x,y,z]=m.steps.find(o=>o.beat==='warning')?.powerAt||[21,52,-91.525];
 const outages=s.status.outages;
 // Exchange.live stores four booths per level. The west studio is
 // level 12, bay 1. Both the console and programme rack must be attached.
 const sending=q.obj?.beat==='warning'&&!q.flags?.aired;
 const bank=s.broadcast;
 const desk=bank?.[4*(12-1)+1];
 // The client allocates the bank before loading equipment. Ignore that
 // all-zero buffer only until it has a live sample or transmission starts.
 if(q.flags&&desk===1)q.flags.studioLive=true;
 const unready=!sending&&!q.flags?.studioLive&&desk===0&&!bank.some(Boolean);
 const west=powered(outages,5.5,y,-91.525)&&(desk!==0||unready);
 if(west&&(!sending||!powered(outages,x,y,z)))return null;
 if(!q.flags?.aired)return m.backup.slice();
 const chair=m.backup.findIndex(o=>o.beat==='chair');
 return chair<0?null:m.backup.slice(chair);
}

function supportsCut(rows,posts){
 // The load survey sends 12 numbers for each attached, working column.
 // A missing packet while loading is not proof of collapse.
 if(!rows?.length||rows.length%12||!posts?.length)return flag(false);
 let cut=0,at;
 for(const p of posts){
  let standing=false;
  for(let i=0;i<rows.length;i+=12){
   if(Math.abs(rows[i]-p[0])>.25||Math.abs(rows[i+2]-p[2])>.25)continue;
   if(rows[i+1]<=p[1]&&rows[i+3]>=p[1]){standing=true;break;}
  }
  if(!standing)cut++;
  else if(!at)at=p;
 }
 const result=meter(cut,posts.length,cut+' / '+posts.length+' CUT');
 if(at)result.at=at;
 return result;
}

// Match the ship's own mooring calculation at the middle slip. The water
// line is local to the hull: a listing deck can be awash before it sinks.
function slipHeight(ship){
 return ship.sink-23*ship.roll+112*ship.pitch;
}
function rescue(ship,extra,level){
 if(!ship||!extra||!Number.isFinite(ship.flood)||ship.flood<0)return flag(false);
 const water=ship.flood,peak=extra.highWater=Math.max(extra.highWater||0,water);
 const standby=!!(ship.gone&2);
 const height=slipHeight(ship);
 const heading=ship.pumps&&!ship.sinking?'DRAINING ':'WATER ';
 const tag=standby?'RESERVE SLIP':Number.isFinite(height)?heading+Math.max(0,height).toFixed(2)+' M':'BILGE PUMPS';
 if(!ship.pumps||ship.sinking)return {done:false,progress:0,tag};
 // The command alone never wins. The water must actually recede and the
 // landing must be above the sea again even if the centre ski was lost.
 const target=Math.min(level,peak*.9);
 const dry=Number.isFinite(height)&&height<=.65;
 const done=peak>0&&water<=target&&dry;
 const progress=peak>target?clamp((peak-water)/(peak-target)):0;
 return {done,progress:done?1:Math.min(.99,progress),tag};
}

function nearestCase(s,q,rail){
 const camera=q.camera,b=s.bounds;
 if(!camera||!b)return;
 let best=Infinity,at;
 for(const item of rail.cases){
  const i=4*item.id;
  if(!(b[i+3]>0))continue;
  const d=(b[i]-camera.x)**2+(b[i+1]-camera.y)**2+(b[i+2]-camera.z)**2;
  if(d<best){best=d;at=[b[i],b[i+1],b[i+2]];}
 }
 return at;
}

function closedCar(s,q,rail,canShoot){
 const id=rail?.train?.[1],b=s.bounds,i=id*4;
 // Once the train has stopped, a magnet alone cannot open its armour.
 // Keep an intact car available to rocket steps for a direct breach.
 if(rail?.down>0&&rail.phase===3&&q.age>=3&&(!canShoot||!id))return blocked();
 const check={done:false,tag:'VAULT CLOSED'};
 if(id&&b?.[i+3]>0)check.at=[b[i],b[i+1],b[i+2]];
 return check;
}

function bullion(s,q,rail,goal){
 if(!rail?.gold)return closedCar(s,q,rail,false);
 const count=rail.collected,check=meter(count,goal,count+' / '+goal+' CASES');
 if(check.done)return check;
 if(!rail.cases)return flag(false);
 if(count+rail.cases.length<goal)return blocked();
 const at=nearestCase(s,q,rail);
 if(at){
  check.at=at;
  if(Math.hypot(at[0]-q.camera.x,at[1]-q.camera.y,at[2]-q.camera.z)>54)check.tag='MOVE CLOSER';
 }
 return check;
}

function safeRig(status,q){
 const id=status.job.id,own=p=>p.owner===q.owner;
 const pin=status.rig?.points?.find(own);
 const line=status.rig?.lines?.find(p=>own(p)&&!p.hook&&(p.first===id||p.second===id));
 return {pin,line,pinned:pin?.body===id};
}

// A case can come to rest against the rear lip before it reaches the deck.
// Require six seconds of stationary physics samples without loading credit.
// A paused frame or a slow network never advances the job's simulation age.
function wedged(job,extra){
 if(!extra)return false;
 const {phase,progress,speed,age,x,y,z,id}=job;
 if(phase!=='loading'||progress!==0||!(speed<.08)||!Number.isFinite(age+x+y+z)){
  extra.stillCase=null;
  return false;
 }
 const last=extra.stillCase;
 if(!last||last.id!==id||age<last.age||Math.hypot(x-last.x,y-last.y,z-last.z)>.08){
  extra.stillCase={age,x,y,z,id};
  return false;
 }
 return age-last.age>=360;
}

function strongbox(status,q,test){
 const job=status.job;
 if(!job?.id)return flag(false);
 if(job.phase==='lost')return blocked();
 if(test==='safe'||job.phase==='won')return flag(true);
 const {pin,line,pinned}=safeRig(status,q);
 if(test==='safePinned')return {done:pinned||!!line,at:job.aim,tag:pin&&!pinned?'MOVE FOR A CLEAR SHOT':'PIN SAFE'};
 if(wedged(job,q.extra))return blocked();
 if(job.phase==='loading')return {done:false,progress:clamp(job.progress),at:job.pickup,tag:'SECURING SAFE'};
 if(line?.truck&&!line.stuck)return {done:false,at:job.pickup,tag:'WINCHING'};
 if(pinned){
  const [x,y,z]=job.pickup;
  return {done:false,at:[x,y,z+.25],tag:'PIN FLATBED'};
 }
 return {done:false,at:job.aim,tag:line?'REHOOK SAFE':'PIN SAFE'};
}

function crane(status,q,test){
 const d=status.derrick;
 // A severed gantry disappears from Meridian's report before a seat is taken.
 if(!d)return status.rail?blocked():flag(false);
 if(d.owner&&d.owner!==q.owner)return blocked();
 if(d.stage==='park')return test==='craneReady'||test==='craneHit'?flag(false):blocked();
 if(d.burst>=0){
  if(test==='craneBurst'&&d.hit>=0||test==='craneDirect'&&d.direct)return flag(true);
  return blocked();
 }
 if(d.cut>=0||d.line===false)return blocked();
 if(test==='craneReady')return flag(d.stage==='ready'&&d.owner===q.owner);
 if(test==='craneHit')return {done:d.hit>=0,tag:d.flight>=0?'SWINGING':'RELEASE'};
 if(test==='craneDirect'&&d.hit>32)return blocked();
 return {done:false,tag:d.hit>=0&&d.hit<=32?'FIRE NOW':'FIRE'};
}

export function specialCheck(s,q,step){
 const st=s.status;
 if(!st)return flag(false);
 const {rail,ship,block,tide,resort,outages}=st;
 const test=step.test||step.action;
 const amount=step.amount??1;
 switch(test){
  case 'supportsCut':return supportsCut(s.supports,step.posts);
  case 'powerOff':return flag(step.any?outages?.length>=6:!powered(outages,...(step.powerAt||step.at)));
  case 'eastDark':{
   // The feed can be cut above the lobby. Compare both studios at the
   // same height so the lower floors can keep their working lights.
   const [x,y,z]=step.powerAt||[21,3,-91.525];
   if(!powered(outages,5.5,y,-91.525))return blocked();
   return flag(!powered(outages,x,y,z));
  }
  case 'spill':{
   const water=s.liveStats?.water;
   return meter(water,amount,volume(water||0)+' / '+volume(amount));
  }
  case 'poolEmpty':{
   const v=resort?.litres;
   if(!Number.isFinite(v)||v<0)return flag(false);
   return {done:v<=3000,progress:clamp((82641-v)/79641),tag:volume(v)+' LEFT'};
  }
  case 'poolDown':return flag(resort?.broken===true);
  case 'dam':return flag(tide?.routed&&tide.age>=0);
  case 'flooded':return inundation(tide,step);
  case 'scuttle':return flag(ship?.sinking);
  case 'pumps':case 'pumpsOn':return flag(ship?.pumps);
  case 'vault':case 'shipVault':return flag(ship?.vault);
  case 'shipLounge':return flag(ship?.lounge>=0);
  case 'shipRail':return flag(ship?.breach>=0&&ship.rail);
  case 'shipFlood':{
   const level=step.level??.002;
   if(!Number.isFinite(ship?.flood))return flag(false);
   const height=slipHeight(ship);
   // A remote breach can list the ship away from the rescue dock. The
   // slip itself must flood, even if another tank is already full.
   const local=step.level!=null;
   const wet=!local||Number.isFinite(height)&&height>.65;
   const tag=local&&Number.isFinite(height)?'WATER '+Math.max(0,height).toFixed(2)+' M':'';
   const fraction=clamp(ship.flood/Math.max(.00001,level));
   const progress=wet?fraction:Math.min(fraction,Number.isFinite(height)?clamp(height/.65):0,.99);
   return {done:ship.flood>level&&wet,progress,tag};
  }
  case 'shipRescue':return rescue(ship,q.extra,step.level??.003);
  case 'train':return flag(rail?.phase===1||rail?.down>0);
  case 'trainDown':
   if(!rail)return flag(false);
   if(rail.phase===2&&!rail.down){
    // The intact train is past the marked crossing. Heists have a
    // recall switch. The opening job has its own alternate pier.
    if(step.action==='railCut')return {done:false,tag:'CALL TRAIN BACK'};
    if(q.age>=2)return blocked();
   }
   return meter(rail.down,amount,rail.missing?'TRACK BROKEN':rail.armed?'PIER ARMED':'CUT THE TRACK');
  case 'goldOpen':return rail?.gold?flag(true):closedCar(s,q,rail,true);
  case 'goldCaught':return bullion(s,q,rail,amount);
  case 'city':return flag(block?.charges>0);
  case 'cityDown':
   if(!block)return flag(false);
   if(block.count<amount)return blocked();
   return meter(block.down,amount,block.down+' / '+amount+' DOWN');
  case 'safe':case 'safePinned':case 'safeLoaded':return strongbox(st,q,test);
  case 'craneReady':case 'craneHit':case 'craneBurst':case 'craneDirect':return crane(st,q,test);
  default:return blocked();
 }
}

function directed(tool,c,at){
 if(!c||!at)return;
 const x=at[0]-c.x,y=at[1]-c.y,z=at[2]-c.z,d=Math.hypot(x,y,z);
 if(!(d>.001&&Number.isFinite(d)))return;
 return {tool,ox:c.x,oy:c.y,oz:c.z,dx:x/d,dy:y/d,dz:z/d};
}

export function specialAction(s,q,step,issue){
 if(!step.action||step.kind!=='switch'&&step.kind!=='special')return false;
 const check=specialCheck(s,q,step),st=s.status;
 if(!st||check.done||check.blocked)return false;
 const action=step.action,map=s.game??q.mission?.map;
 let strike;
 if(map===4&&action==='dam')strike={tool:29};
 if(map===5){
  if(action==='pumps'&&st.ship?.pumps)return false;
  const x=action==='scuttle'?1:action==='vault'?3:action==='pumps'?5:0;
  if(x)strike={tool:29,x};
 }
 if(map===2)switch(action){
  case 'train':strike={tool:13};break;
  case 'railCut':
   strike=st.rail?.phase===2?{tool:13}:{tool:14,x:step.at[0]};
   break;
  case 'gold':
   if(st.rail?.gold)strike=directed(15,q.camera,check.at||step.at);
   break;
  case 'safe':strike={tool:27};break;
  case 'city':strike={tool:29};break;
  case 'craneSeat':strike={tool:36};break;
  case 'craneSwing':
   // The reserved seat expires if the operator takes a long detour.
   if(st.derrick?.stage==='park'&&!issue({tool:36}))return false;
   if(st.derrick?.stage==='ready'||st.derrick?.stage==='park')strike={tool:37};
   break;
  case 'craneFire':if(st.derrick?.hit>=0)strike={tool:38};break;
  case 'winch':{
   if(!st.job||st.job.phase==='loading')break;
   const {pin,line,pinned}=safeRig(st,q);
   if(line?.truck&&!line.stuck)break;
   strike=directed(24,q.camera,check.at);
   // A dart embedded in the sill is a real attachment. Cancel it before
   // taking a new shot, or the next dart would winch the wrong object.
   if(strike&&(pin&&!pinned||line)&&!issue({tool:25}))return false;
   break;
  }
 }
 return !!(strike&&issue(strike));
}
