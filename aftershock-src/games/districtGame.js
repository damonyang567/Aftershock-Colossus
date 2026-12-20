// Shared play rules only. No geometry imports from other districts.
import {placeFold,checkFolds} from './folds.js';
import {credit} from './rounds.js';
import {services,trips} from './risers.js';
import {wire,parcelStep} from './satchels.js';
import {radioShot,stepShots,shotStatus} from './longshot.js';
import {fall} from './skyhook.js';
import {magnet,held,moveLoad,tows} from './magnet.js';
import {cableStart,cableAction,cableStep,cableStatus,cableBusy} from './cables.js';
import {traffic,roadAction,roadStep,trafficStatus} from './traffic.js';
import {radiantFires} from '../solid/tools.js';

// Every map gets the city's launchers, sling/gravity/winch/portals and scoring:
// a strike breaks what it hits and its owner is credited with what fell.
// A map's own rules ride on top.
export function asGame({id,map}){
 return {
  id,crewFlights:true,lastAction:Math.max(46,map.lastAction??0),floor:map.floor,materials:map.materials,
  build:map.build,
  start(w){
   cableStart(w);services(w);traffic(w);
   const a=w.state;
   a.cars=w.solver.nodes.filter(n=>n.drive&&!n.stream);
   a.hands=new Map();a.shells=[];a.followers=[];
   a.hits=0;a.last=null;a.packs=[];a.loosePack=false;
   map.start?.(w);
  },
  action(w,e){
   if(w.state.parking&&Number.isFinite(e.tick))w.state.parking.offset=e.tick-w.tick;
   const s=w.solver,before=s.total,first=s.bombs.length;
   if(map.action)map.action(w,e);
   else if(e.tool===45)placeFold(s,e,map.walkBounds);
   else if(e.tool===4||e.tool===44)wire(w,e);
   else if(e.tool>=30&&e.tool<=32)radioShot(w,e);
   else if(e.tool>=24&&e.tool<=26)cableAction(w,e);
   else if(e.tool>=20&&e.tool<=23||id===102&&e.tool===46)roadAction(w,e);
   else if(e.tool>=10&&e.tool<=12)magnet(w,e);
   else if(e.tool<=9)s.act(e);
   credit(s,e.owner,before);
   for(let i=first;i<s.bombs.length;i++)if(!s.bombs[i].owner)s.bombs[i].owner=e.owner;
  },
  update(w){
   checkFolds(w.solver);
   trips(w);moveLoad(w);roadStep(w);
   const a=w.state;
   if(a.longshots)stepShots(w);
   if(a.rig.lines.length||a.rig.pins.size)cableStep(w);
   if(a.packs.length)parcelStep(w);
   map.update?.(w);
  },
  active(w){
   const a=w.state;
   return !!(a.loosePack||a.longshots||cableBusy(w)||a.patrol?.moving||a.patrol?.rides.size||a.hands.size||a.followers.length||a.shells.length||map.active?.(w));
  },
  status(w){
   const a=w.state,rig=a.rig,s=w.solver;
   return {
    ...(s.folds?.length?{folds:s.folds}:{}),
    ...(a.outages?{outages:a.outages}:{}),
    ...(s.fires?.size?{burners:radiantFires(s.fires)}:{}),
    ...(a.longshots?{guided:shotStatus(w)}:{}),
    ...(a.shells.length?{fall:fall(w),tows:tows(w)}:{}),
    ...(rig.seq||rig.lines.length||rig.pins.size?{rig:cableStatus(w)}:{}),
    road:trafficStatus(w),
    hands:held(w),last:a.last,hits:a.hits,
    ...(map.status?.(w)||{})
   };
  }
 };
}
