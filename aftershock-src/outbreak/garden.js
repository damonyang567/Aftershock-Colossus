// Last Ride Out's Garden Loop uses the two real apertures crossed by the
// Rain Check lap. The ring, map label, purchase and leaves share one point.
import {initWash} from './wash.js';
import {courseFor} from './rain.js';
import {createCuts,gates,cutPrice} from './sourceCuts.js';

function gate(s){
 const panels=[1,-1].map(side=>{
  const pin=[s.x,s.z+s.hinge*side],tip=[s.x,s.z];
  return {segment:[pin,tip],length:s.hinge/2};
 });
 // Donor yardData part 9 has both fixed posts 132 mm behind the
 // hinge pins. They stay put when the two leaves swing clear.
 const posts=[1,-1].map(side=>({x:s.x,z:s.z+side*(s.hinge+.132),s:0,c:side,
  length:.096,depth:.106,top:s.bit===1?1.908:1.974}));
 return {...s,p:[s.x,s.z],n:[1,0],panels,posts,solids:[...panels,...posts],open:false,mounted:false};
}
const rooms=new WeakMap();
function setup(nav,course){
 const gardenGates=[gate(course.stations[1]),gate(course.stations[3])];
 const map={gardenGates},who={world:map,p:[0,0]},r={who,nav,gardenGates,updated:-1,revision:-1};
 gates(map);
 // At Meridian North, a quarter turn seals a walker between the
 // theatre wall and the leaf. Use a physical stop on this pair.
 // The same hinge pose drives the artwork, impacts and walking.
 if(nav.map===2){
  const north=gardenGates[0],pose=north.pose;
  north.pose=(t,side=1)=>pose(t,side*72/90);
 }
 for(const s of gardenGates)s.pose(0);
 // The existing route builder re-seeds only when a leaf changes. A
 // closed cut may have left a valid search to a now unnecessary detour.
 const path={
  visible(p,to){
   if(to.actor)return nav.clear(who.player,to.actor);
   const s=gardenGates.find(g=>Math.abs(g.z-to[1])<.001);
   return s?.mounted&&Math.abs(who.y-s.y)<=.58&&
    nav.clear(who.player,{x:to[0],y:s.y,z:to[1]});
  },
  refreshGates(){if(nav.routes)nav.routes=new WeakMap();},
  plot(){},seeds(){}
 };
 r.api=createCuts(who,map,path,{door(){},buy(){},
  washDay(pan,count){r.washSound={at:who.time,pan,count};}
 });
 initWash(r);
 rooms.set(nav,r);return r;
}
function footing(nav,s,z){
 const hit=nav.grid.ray(s.x,s.y+.12,z,0,-1,0,.2,false);
 return !!hit&&hit.ny===1&&Math.abs(hit.d-.12)<.06;
}
function setBuyer(r,p){
 const a=r.who;a.player=p;a.y=p.y;a.p[0]=p.x;a.p[1]=p.z;a.points=p.points||0;
 a.cycle=p.gear?.cycle||0;
}
export function gateRoom(w,nav){
 const c=courseFor(nav?.map);
 if(!c||!w||!nav.grid?.ray)return null;
 let r=rooms.get(nav);
 // A release can land under an open round: gates made before they said
 // where their posts stand are made again, as for a late arrival.
 if(!r||r.seed!==w.seed||r.updated>w.frame||!r.gardenGates[0].posts){
  r=setup(nav,c);r.seed=w.seed;
  // The donor assigns opposite swing directions in a shared run. Set
  // the room role before applying an already-open late-join snapshot.
  if(!nav.solo)r.who.coop=r.team={host:true};
  r.api.apply(w.cuts||0,false);
 }
 r.who.coop=nav.solo?null:(r.team??={host:true});
 const changed=r.grid!==nav.grid||r.revision!==nav.grid.revision;
 if(changed||r.updated<0||w.frame-r.checked>=10){
  r.grid=nav.grid;r.revision=nav.grid.revision;r.checked=w.frame;
  let remount=false;
  for(const s of r.gardenGates){
   // A blast can take out a jamb while leaving the inset hinge pin
   // standing. Test the real post bases too. A dry floor edit changes
   // the shared mount, never the purchase bits or the player's points.
   if(changed||r.revision==null||s.support===undefined)
    s.support=footing(nav,s,s.z)&&footing(nav,s,s.z+s.hinge)&&footing(nav,s,s.z-s.hinge)&&
     footing(nav,s,s.posts[0].z)&&footing(nav,s,s.posts[1].z);
   const on=s.support&&!nav.inPool?.(s);
   if(on!==s.mounted)remount=true;
   s.mounted=on;
  }
  if(remount&&r.updated>=0&&nav.routes)nav.routes=new WeakMap();
 }
 if(r.updated>=0&&r.updated<w.frame)r.api.update((w.frame-r.updated)*.05);
 if(r.api.snapshot()!==(w.cuts||0)){
  if(w.players?.[0])setBuyer(r,w.players[0]);
  r.api.apply(w.cuts||0,true);
  r.notice=w.time+1.7;
 }
 r.updated=w.frame;
 nav.garden=r;
 return r;
}
function find(w,p,nav){
 if(!w||!p||!(p.hp>0)||p.away||p.flightOwner||p.bloomTicks||nav.soloPaused||
    (w.phase!=='playing'&&w.phase!=='break')||Math.abs(p.x)>=2.5)return;
 const r=gateRoom(w,nav);
 if(!r)return;
 setBuyer(r,p);
 const a=r.api.target();
 if(!a)return;
 const s=r.gardenGates.find(s=>s.p===a.p);
 return {r,s,a,choice:s.bit===1?1:3};
}
export function cutChoice(w,p,nav){return find(w,p,nav)?.choice||0;}
export function useCut(w,p,nav,input,ctx){
 if(!input.usePressed||input.keep||input.viewed!==-1)return false;
 const q=find(w,p,nav);
 if(!q||q.choice!==input.choice)return false;
 const {r,a,s}=q,before=r.api.snapshot();
 // All guest Use edges arrive at the room writer. The original action
 // rechecks range and points before moving either hinge or charging.
 a.use();
 if(r.api.snapshot()===before)return false;
 p.points=r.who.points;w.cuts=r.api.snapshot();r.notice=w.time+(w.cuts===3&&nav.solo?3:1.7);
 ctx?.emit?.({kind:113,owner:p.id,weapon:p.gear?.['g'+p.gear?.slot]||0,
  tier:p.gear?.['t'+p.gear?.slot]||0,x:s.x,y:s.y+1.32,z:s.z,mat:cutPrice});
 return true;
}
export function cutPrompt(w,p,nav,use,mini){
 const q=find(w,p,nav);
 if(q){
  const enable=p.points>=cutPrice,price=cutPrice-p.points;
  const title=(enable&&!mini?use+'   ':'')+q.a.label;
  const note=enable?(w.cuts?'Open the second cut to complete the loop':'Garden Loop   ·   Opens for everyone'):
   'Need '+price+' more '+(price===1?'pt':'pts');
  return {title,note,enable,caption:'OPEN'};
 }
 const r=rooms.get(nav);
 const caught=nav.solo&&w.cuts===3&&r?.api.wash;
 if(caught&&w.time-caught.at<1.85&&p?.hp>0&&!p.away){
  return {title:'WASH DAY',note:caught.crowd.length+' tangled   ·   3s',enable:false,caption:''};
 }
 if(r?.notice>w.time&&p?.hp>0&&r.gardenGates.some(s=>s.open&&Math.abs(p.y-s.y)<1&&Math.hypot(p.x-s.x,p.z-s.z)<5)){
  return {title:w.cuts===3?'GARDEN LOOP COMPLETE':r.who.notice?.split('   /   ')[0]||'CUT OPEN',
   note:w.cuts===3?(nav.solo?mini?'Lead two through':'Lead two through a cut for Wash Day':'Both cuts are open'):'Open the other cut to complete the loop',enable:false,caption:''};
 }
 return null;
}
