import {placeFold,checkFolds} from './folds.js';
import {credit} from "../games/rounds.js";
import {services,trips} from './risers.js';
import {wire,parcelStep} from './satchels.js';
import {radioShot,stepShots,shotStatus} from './longshot.js';
import {fall} from './skyhook.js';
import {magnet,held,moveLoad,tows} from './magnet.js';
import {cableStart,cableAction,cableStep,cableStatus,cableBusy} from './cables.js';
import {traffic,roadAction,roadStep,trafficStatus} from './traffic.js';
import {coast} from '../solid/coast.js';
import {coastalShift} from '../solid/limits.js';
import {radiantFires} from '../solid/tools.js';
import {start as startTide,action as breach,update as advanceTide,status as tideStatus,active as tideActive} from './tide.js';

function start(w){
 w.solver.chips.shiftZ=coastalShift;
 cableStart(w);services(w);traffic(w);
 const a=w.state;
 a.cars=w.solver.nodes.filter(n=>n.drive&&!n.stream);
 a.hands=new Map();a.shells=[];a.followers=[];
 a.hits=0;a.last=null;a.packs=[];a.loosePack=false;
 startTide(w);
}
function action(w,e){
 const s=w.solver,before=s.total,start=s.bombs.length;
 dispatchAction(w,e);
 credit(s,e.owner,before);
 for(let i=start;i<s.bombs.length;i++)if(!s.bombs[i].owner)s.bombs[i].owner=e.owner;
}
function dispatchAction(w,e){
 if(e.tool===45)placeFold(w.solver,e);
 else if(e.tool===4||e.tool===44)wire(w,e);
 else if(e.tool>=30&&e.tool<=32)radioShot(w,e);
 else if(e.tool===29)breach(w,e);
 else if(e.tool>=24&&e.tool<=26)cableAction(w,e);
 else if(e.tool>=20&&e.tool<=23)roadAction(w,e);
 else if(e.tool>=10&&e.tool<=12)magnet(w,e);
 else if(e.tool<=9)w.solver.act(e);
}
function status(w){
 const a=w.state,rig=a.rig,s=w.solver;
 return {
  ...(s.folds?.length?{folds:s.folds}:{}),
  ...(a.outages?{outages:a.outages}:{}),
  ...(s.fires?.size?{burners:radiantFires(s.fires)}:{}),
  ...(a.longshots?{guided:shotStatus(w)}:{}),
  ...(a.shells.length?{fall:fall(w),tows:tows(w)}:{}),
  ...(rig.seq||rig.lines.length||rig.pins.size?{rig:cableStatus(w)}:{}),
  road:trafficStatus(w),
  hands:held(w),last:a.last,hits:a.hits,tide:tideStatus(w)
 };
}
function update(w){
 checkFolds(w.solver);
 trips(w);moveLoad(w);roadStep(w);
 const a=w.state;
 if(a.longshots)stepShots(w);
 if(a.rig.lines.length||a.rig.pins.size)cableStep(w);
 if(a.packs.length)parcelStep(w);
 advanceTide(w);
}
function active(w){
 const a=w.state;
 return !!(a.loosePack||a.longshots||cableBusy(w)||a.patrol?.moving||a.patrol?.rides.size||a.hands.size||a.followers.length||a.shells.length||tideActive(w));
}
export const riptide={id:4,crewFlights:true,build:coast,lastAction:45,start,action,update,active,status};
