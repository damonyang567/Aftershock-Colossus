// The two routes share physical landmarks with the original Rain Check
// circuit. The front walk is also the nearest straight road between the
// two lights. A closed gate moves its ring 3.1m onto that side of the cut.
import {powerSite} from './power.js';
import {courseFor} from './rain.js';
export const storyWave=w=>w.victoryRound||(w.phase==='break'?w.wave-1:w.wave);
const point=(x,y,z,name,radius)=>({x,y,z,name,radius});
function route(c,cuts,board){
 const [,n,d,s]=c.stations,sign=Math.sign(d.x);
 const gate=(g,bit,name)=>point(g.x+(cuts&bit?0:3.1*sign),g.y,g.z,name,1.85);
 return {board,north:gate(n,1,'North Cut'),south:gate(s,2,'South Cut'),
  home:point(d.x,d.y,d.z,'Front step',1.75),
  lantern:point(d.x,d.y,s.z-3.5,'South median',1.6),
  pools:[point(d.x,d.y,n.z,'NORTH LIGHT',6.5),point(d.x,d.y,s.z,'SOUTH LIGHT',6.5)]};
}
export function lightRoute(w,nav,cuts=w?.cuts||0){
 const c=courseFor(nav?.map);
 if(!c||!w)return null;
 const board=powerSite(nav,w),last=nav.lightWalk;
 if(!last||last.c!==c||last.cuts!==cuts||last.r.board!==board)
  nav.lightWalk={c,cuts,r:route(c,cuts,board)};
 return nav.lightWalk.r;
}
export function lightReady(w,nav){
 if(!w?.powerOn||!(w.guardPrize>0)||!(w.wave>=7)||w.lastCall?.stage!=='done'||!(w.lastCall.age>=12)||
    w.rain?.left||w.phase!=='playing'&&w.phase!=='break')return false;
 const r=lightRoute(w,nav);
 if(!r?.board)return false;
 if(!nav.onFloor)return true;
 // All callers, including ten independent Use prompts, share the same
 // support probes. Blast damage invalidates the result on that revision.
 const a=nav.lightWalk,late=storyWave(w)+1>=12;
 if(a.frame==null||w.frame<a.frame||w.frame-a.frame>=8||a.late!==late||a.rev!==nav.grid?.revision){
  a.frame=w.frame;a.late=late;a.rev=nav.grid?.revision;
  a.valid=nav.onFloor(r.south)&&nav.onFloor(r.north)&&nav.onFloor(r.home)&&(!late||nav.onFloor(r.lantern));
 }
 return !!a.valid;
}
export function finaleVictory(w,kind,round){
 w.firstLightAttempted=true;w.victory=kind;w.victoryRound=round;
 w.phase='lost';w.lostAt=w.time;
}
