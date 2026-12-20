import {capture,tracks} from './crewCapture.js';
// Keep the animated silhouette in shadow and reflection cameras, including
// the local owner. The street camera already hides the owner's helmet.
import {roundMap} from './rounds.js';
import {state} from '../state.js';
import {updateCrewMotion} from './crewMotion.js';

export function crewTier(suit){
 return suit.mode===5&&suit.mine?1:suit.tier||0;
}

// The room holds ten players. Bound the work even in a crowded preview.
// Reuse the short ordered list. Never sort or retain the room's guest list.
const picks=new Array(10),rank=new Float64Array(10),level=new Uint8Array(10);
const history=new WeakMap();
let pressure=false,since=-1,clock=-1;
function budget(now,quality){
 // A fleeting hitch should not rebuild several suits just as the frame
 // recovers. Prefer the new budget immediately on a room clock reset.
 if(clock<0||now<clock||now-clock>1){pressure=quality<.8;since=-1;}
 clock=now;
 if(pressure?quality>.93:quality<.78){
  if(since<0)since=now;
  if(now-since>=(pressure?.85:.24)){pressure=!pressure;since=-1;}
 }else since=-1;
}
function apply(q,tier){
 if(q.tier!==tier)q.tier=tier;
}
export function dressCrew(guests,eye,pitch){
 if(!guests?.length||!eye||!(pitch>0&&Number.isFinite(pitch)))return;
 const timed=typeof time!=='undefined'&&Number.isFinite(time.now);
 const now=timed?time.now:0;
 const lens=typeof mainCamera!=='undefined'?mainCamera:null;
 const width=typeof canvas!=='undefined'?canvas.width:0;
 const height=typeof canvas!=='undefined'?canvas.height:0;
 const quality=typeof detail==='number'?detail:1;
 budget(now,quality);
 const small=height>0&&(height<550||width<630);
 const near=pressure?2:small?3:4,limit=pressure?6:small?8:10;
 const r=lens?.rotation,p=lens?.at,fov=lens?.camera;
 // A picture-in-picture or an incomplete camera has no authority to
 // exclude a person from the main view. Use radial distance in that case.
 const camera=r&&p&&width>0&&height>0&&fov>0&&fov<Math.PI&&
  Number.isFinite(r.x+r.y+(r.z??0))&&
  (p.x-eye.x)**2+(p.y-eye.y)**2+(p.z-eye.z)**2<.04;
 let sy,cy,sp,cp,sr,cr,top,side,xguard,yguard;
 if(camera){
  sy=Math.sin(r.y);cy=Math.cos(r.y);sp=Math.sin(r.x);cp=Math.cos(r.x);
  sr=Math.sin(r.z||0);cr=Math.cos(r.z||0);
  top=Math.tan(fov*.5);side=top*width/height;
  xguard=Math.sqrt(1+side*side);yguard=Math.sqrt(1+top*top);
 }
 // A seat lease briefly outlives a map change. Its previous wearer
 // still has a local suit, but the scene shader is already hiding it.
 const activeMap=state.ready&&state.game;
 let count=0,slot=0;
 for(let i=0;i<guests.length;i++){
  const guest=guests[i],a=guest?.at,q=guest?.suit;
  if(!a||!q||!q.linked||q.mine||!roundMap(q.mode)||q.weapon===12||q.weapon>14)continue;
  if(!Number.isFinite(a.x+a.y+a.z))continue;
  updateCrewMotion(guest,now);
  if(slot<14)capture(guest,now,++slot);
  else if(q.capture)q.capture=0;
  const x=a.x-eye.x,y=a.y+.94-eye.y,z=a.z-eye.z,last=q.tier||0;
  const d2=x*x+y*y+z*z;
  let depth2=d2,edge=0;
  // Other people may spawn with their helmets inside this camera.
  // Use the same crouching head centre as the vertex pass and restore
  // detail before its .58 m cutoff. A downed ally can be at our feet.
  const helmet=y+.626-Math.max(0,Math.min(.95,q.crouch||0));
  let outside=(activeMap&&q.mode!==activeMap)||x*x+z*z+helmet*helmet<(last===3?.25:.16);
  if(camera&&!outside){
   // Spawn's camera rotation is YXZ, with a forward ray along -Z.
   // Projected scale follows view depth, including the sides of a wide
   // screen. Roll matters when the ship heels or a rocket shakes the lens.
   const horizontal=-sy*x-cy*z,depth=horizontal*cp+y*sp;
   const right=cy*x-sy*z,up=y*cp-horizontal*sp;
   const u=Math.abs(right*cr+up*sr),v=Math.abs(up*cr-right*sr);
   // Include the raised launcher, leaping boots and a margin for a fast
   // turn. The wider exit plane stops churn when walking along the edge.
   const margin=last===3?2.25+.09*Math.max(0,depth):2.85+.16*Math.max(0,depth);
   outside=depth< -margin||u>side*depth+margin*xguard||v>top*depth+margin*yguard;
   // A close teammate just outside the sides of the screen can have a
   // near-zero depth. Don't give that sliver the whole close-up budget.
   // Blend smoothly back to radial size beyond the image border.
   const projected=depth>0?depth*depth:0;
   edge=Math.max(0,1-projected/Math.max(.0001,d2));
   const border=Math.max(0,u-side*depth,v-top*depth);
   const blend=Math.min(1,border/(.6+.06*Math.max(0,depth)));
   depth2=projected+Math.max(0,d2-projected)*blend;
   if(pressure)depth2+=.45*(d2-depth2);
  }
  // Retain a level through a short quality dip. Upgrades, camera cuts
  // and a player returning from the shadow pass are always immediate.
  let h=history.get(guest);
  const fresh=!h||now<h.time||now-h.time>.4||h.id!==q.radioID;
  if(!h){h={time:now,id:q.radioID,since:-1};history.set(guest,h);}
  if(fresh){h.since=-1;h.id=q.radioID;}
  h.time=now;
  // Approximate whole-body heights at the two cuts. Enter the close
  // suit at 209 pixels and keep it to 177. The middle silhouette
  // enters at 96 pixels and stays until 79, even through a small bob.
  const size=depth2*pitch*pitch,close=last===0?.0103:.0087,far=last<=1?.023:.019;
  let tier=outside?3:size>far*far?2:size>close*close?1:0;
  if(timed&&!outside&&tier>last&&!fresh&&last!==3){
   if(h.since<0)h.since=now;
   if(now-h.since<.17)tier=last;
  }else h.since=-1;
  if(tier>=2){apply(q,tier);continue;}
  // Rank centre-screen and nearby players first. A slight preference
  // for the current level keeps tied neighbours from trading places.
  const score=tier+d2*pitch*pitch*(1+.72*edge)*(last===tier?.72:1);
  const dropped=count===limit?picks[limit-1]:null;
  let at=count;
  while(at>0&&score<rank[at-1]){
   if(at<limit){rank[at]=rank[at-1];picks[at]=picks[at-1];level[at]=level[at-1];}
   at--;
  }
  if(at>=limit){apply(q,2);continue;}
  if(dropped)apply(dropped,2);
  else count++;
  picks[at]=q;rank[at]=score;level[at]=tier;
 }
 if(slot&&typeof gpu!=="undefined"&&gpu.writeBuffer)gpu.writeBuffer(tracks,32,slot*32);
 for(let i=0;i<count;i++){
  apply(picks[i],i<near?level[i]:1);
  picks[i]=null;
 }
}
