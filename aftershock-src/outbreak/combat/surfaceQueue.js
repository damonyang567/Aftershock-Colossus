// The ship renderer has 808 aperture slots. Leave the last 104 for
// rockets and a further 64 above the regular wall allowance for glass.
// The action log also includes rejected, overlapping and moving hits:
// a request is not proof that the worker spent a physical cut.
export const hullLimit=640,glassLimit=704,cutLimit=4096;
const requestLimit=cutLimit+128;
// Tool 70 already carries an unsigned byte. Keep the low bits as the
// original power and distinguish aimed breaching rounds from pulses,
// blade strikes and other guns of the same power in the replay.
export const breachFlag=128;

// The three one-use glass gates in solid/odyssey are independent of
// ordinary pane cuts. Use their rounded solver extents only for late
// admission. The worker still traces and checks the actual gate owner.
function waterGate({x,y,z,mat}) {
 if(mat===47 && Math.abs(x-28.85)<=.101 && Math.abs(z+67.5)<=2.501)
  return y>=-3.501 && y<=-.299?4:0;
 if(Math.abs(z+10.5)>3.501 || y<43.999)return 0;
 if(mat===10)return Math.abs(x-13)<=.064 && y<=45.326?1:0;
 return mat===47 && Math.abs(x-27.55)<=.101 && y<=45.126?2:0;
}

// This impact was accepted by the previous host before the handoff.
// Mirror the live request budget and per-crew cadence without posting again.
export function recoverImpact(player,time,hit,survivors){
 const g=player.gear,count=g.impactCount||0;
 const missing=hit.mat===undefined;
 const gate=hit.dynamic?0:missing&&hit.map===5?
  waterGate({...hit,mat:10})||waterGate({...hit,mat:47}):waterGate(hit);
 if(count>=requestLimit){
  const used=count-requestLimit;
  if(!gate||used&gate)return false;
  g.impactCount=requestLimit+(used|gate);
 }else{
  if(count>=cutLimit&&!missing&&hit.mat!==10&&hit.mat!==47)return false;
  g.impactCount=count+1;
 }
 g.nextImpact=Math.max(g.nextImpact||0,Math.fround(time+.05*Math.ceil((survivors||1)/2)));
 return true;
}

// Fire already honors weapon cadence in the 20 Hz authority. A second,
// slower cooldown used to throw away most rifle hits, even playing solo.
export function queueImpact(ctx,player,hit,origin,dir,power,seed,offset,bypassCooldown=false){
 const g=player.gear,t=ctx.time,glass=hit.mat===10||hit.mat===47;
 const count=g.impactCount||0;
 if(hit.windowFrame||!ctx.strike)return false;
 // The shotgun fan is traced before the centre. Fold wall contacts
 // (including a shallow ray into a crater lip) into the aimed cut so
 // pellets cannot spend its cooldown or run several structural solves.
 // Glass and steep shots into the floor still take the fan.
 // In-flight Comets have a reserved key and no offset callback, even
 // when the player has switched to a breaching weapon since launch.
 const gun=g['g'+g.slot];
 const breach=offset&&power>=3&&!glass&&!hit.dynamic&&
  (!hit.ny||Math.max(Math.abs(dir[0]),Math.abs(dir[2]))>=.5)&&
  (gun===16||gun!==12&&g['t'+g.slot]>0);
 if(breach&&bypassCooldown)return false;
 // A fan pellet can hit glass or loose debris beside the aimed wall.
 // Share its cooldown only with the centre of this same trigger pull.
 const ready=Math.fround(t)>=(g.nextImpact||0);
 if(!ready&&!bypassCooldown&&!(breach&&gun===16&&ctx.fanGear===g&&ctx.fanSerial===g.serial))return false;
 let next=count+1;
 if(glass){
  if(count>=requestLimit || !hit.dynamic && ctx.shipHits>=glassLimit){
   const gate=hit.dynamic?0:waterGate(hit);
   if(!gate)return false;
   // Once the ordinary budget ends, its spare values encode one bit
   // per gate. A stale pool pane cannot spend the rail or lounge shot.
   if(count>=requestLimit){
    const used=count-requestLimit;
    if(used&gate)return false;
    next=requestLimit+(used|gate);
   }
  }
 }else if(count>=cutLimit)return false;
 // A moving chunk can engulf the eye. The worker cannot establish an
 // entry face for a zero-length ray. Keep the cue and save the next cut.
 if(hit.mat===1||hit.distance===0)return false;
 if(!glass&&!hit.dynamic&&(ctx.shipHits>=hullLimit||ctx.cuts>=cutLimit))return false;
 const [ox,oy,oz]=origin,[dx,dy,dz]=dir;
 // Solo and pairs can cut every combat step. In larger volleys share
 // about 40 wall requests/sec across the crew, leaving rockets on their
 // independent path. The next eligible time stays in the gear checkpoint.
 const steps=Math.ceil((ctx.survivors||1)/2);
 if(bypassCooldown&&ready&&gun===16){ctx.fanGear=g;ctx.fanSerial=g.serial;}
 else if(!bypassCooldown&&ctx.fanGear===g)ctx.fanGear=null;
 g.nextImpact=Math.fround(t+.05*steps);
 g.impactCount=next;
 // Only an accepted bullet needs a new key. A Comet already reserved
 // its own when it launched, before any receiver saw its flight.
 if(offset)seed^=offset(ctx,seed);
 ctx.strike({tool:70,owner:player.id,seed:seed>>>0,mat:breach?breachFlag+power:power,
  x:hit.x,y:hit.y,z:hit.z,ox,oy,oz,dx,dy,dz});
 return true;
}
