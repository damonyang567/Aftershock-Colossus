// Gale is personal even when several survivors use one post at once.
// Keep only the local seat's ticket. A new bank can reconstruct the
// complete reel from the weapon seed without sending animation data.
import {stats} from '../../combat/arsenal.js';
import {cards} from '../../combat/reel.js';
import {placement} from '../placement.js';
import {paintSign} from './base.js';
import {fitParcel,parcelPose,resetPose,displayItem} from './fit.js';
const clicks=[.32,.5,.7,.93,1.2,1.51,1.89,2.34];
const phase=['idle','rolling','offer','closing'];
const spans=[0,2.85,10,.48];
let box,beam,prize,state;
let valid=false;
export function hasParcel(){return valid}
function remove(t){if(placement(t))destroy(t);return null}
function hide(){
 box=remove(box);beam=remove(beam);prize=remove(prize);valid=false;
}
export function clearParcel(){
 hide();state=null;resetPose();
}
function begin(w,p,a){
 const l=w.landing;
 const site={p:[a.x,a.z],at:[a.x,a.y,a.z],pitch:0,roll:0,
  yaw:l?Math.atan2(l.x-a.x,l.z-a.z):-.34};
 const post={site,draws:0,guaranteed:false,shown:null,sealed:false,flash:0};
 return {id:p.id,seat:p.seat,seed:w.seed,post,p:[p.x,p.z],time:w.time,
  frame:-1,lit:-Infinity,seen:false,afford:false,active:false};
}
function here(t,a){
 const at=placement(t);
 return at&&Math.abs(at.x-a.x)<.001&&Math.abs(at.y-a.y)<.001&&Math.abs(at.z-a.z)<.001;
}
function add(a,spec){return spawn({...spec,at:[1,a.x,a.y,a.z],size:[8,8,8]})}
function setPose(q,p,a,eye){
 const g=p.gear,post=state.post,now=typeof time==='undefined'?q.time:time.now;
 if(q.frame!==state.frame||post.phase!==phase[g.post]||now<state.stamp){
  state.stamp=now;state.frame=q.frame;
 }
 // Interpolate the picture only. A guest can never see a premature prize,
 // claim early, continue a frozen draw, or pay from a predicted timer.
 const dt=p.hp>0&&!p.away?Math.max(0,Math.min(.05,now-state.stamp)):0;
 state.time=q.time+dt;state.p[0]=p.x;state.p[1]=p.z;state.y=p.y;
 state.ads=g.ads||0;state.actors=q.enemies;
 state.dark=Math.min(1,Math.max(0,(q.time-18)/205));
 state.compact=typeof pointer!=='undefined'&&!!pointer.touch;
 const prefs=typeof me!=='undefined'?me:null;
 const reduced=!!prefs?.reduceMotion,soft=reduced||!!prefs?.reduceFlashing;
 post.phase=phase[g.post];post.elapsed=g.post?Math.min(spans[g.post]-.00001,Math.max(0,spans[g.post]-g.postTime+dt)):0;
 post.guaranteed=g.misses>=3;
 post.shown=null;post.sealed=false;post.flash=0;
 if(g.post===1){
  if(state.roll!==g.seed||!state.cards){state.roll=g.seed;state.cards=cards(g);}
  let n=0;
  while(n<8&&post.elapsed+.000001>=clicks[n])n++;
  if(n){
   post.shown=state.cards[n-1];post.sealed=n===8;
   if(!soft)post.flash=Math.exp(-13*Math.max(0,post.elapsed-clicks[n-1]));
  }
 }else if(g.post===2)post.shown=stats(g.prize);
 if(g.post===2||g.misses||g.declined)post.draws=1;
 const afford=p.points>=500||p.treat===2&&p.treatTicks>0;
 if(!state.afford&&afford&&!g.post&&!post.draws&&!state.seen){state.lit=state.time;state.seen=true;}
 if(!afford||g.post)state.lit=-Infinity;
 state.afford=afford;
 const glow=fitParcel(parcelPose,state,post.site,state.time-state.lit,reduced);
 if(soft)parcelPose[67]=Math.min(.24,parcelPose[67]);
 return glow&&!soft;
}
export function showParcel(w,p,eye){
 const a=w?.stations?.find(s=>s.kind==='gale');
 if(!p?.gear||p.away||!a||w.phase==='lost'||!Number.isFinite(a.x+a.y+a.z)){
  if(state)clearParcel();
  return false;
 }
 if(state&&(state.id!==p.id||state.seat!==p.seat||state.seed!==w.seed||w.frame<state.frame||
    state.post.site.at[0]!==a.x||state.post.site.at[1]!==a.y||state.post.site.at[2]!==a.z))clearParcel();
 const from=eye||p;
 if((from.x-a.x)**2+(from.y-a.y)**2+(from.z-a.z)**2>62**2){
  if(valid)hide();return false;
 }
 if(typeof gpu==='undefined'||!gpu?.writeBuffer||!paintSign()){
  if(valid)hide();return false;
 }
 if(!state)state=begin(w,p,a);
 try{
  const glow=setPose(w,p,a,eye);
  if(!here(box,a)){box=remove(box);box=add(a,{'outbreak/visual/parcel/post':true});}
  if(glow&&!here(beam,a))beam=add(a,{'outbreak/visual/parcel/beam':true});
  else if(!glow&&beam)beam=remove(beam);
  const item=displayItem;
  if(item){
   if(!here(prize,a))prize=add(a,{galeDisplay:{first:item.start,corners:item.count,groups:Math.ceil(item.count/96)}});
   else if(prize.galeDisplay.first!==item.start){
    prize.galeDisplay.first=item.start;prize.galeDisplay.corners=item.count;
    prize.galeDisplay.groups=Math.ceil(item.count/96);
   }
  }else if(prize)prize=remove(prize);
  gpu.writeBuffer(parcelPose);
  valid=true;return true;
 }catch(error){
  // A room change can retire the draw registration before this local
  // reference. Keep the ordinary service prompt usable during recovery.
  clearParcel();return false;
 }
}
