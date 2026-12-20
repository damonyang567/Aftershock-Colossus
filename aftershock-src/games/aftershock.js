import {placeFold,checkFolds} from './folds.js';
import {credit} from "../games/rounds.js";
import {armParking,disturbParking,parkedStatus} from './parked.js';
import {alarmFlock} from './flightline.js';
import {services,trips} from './risers.js';
import {wire,parcelStep} from './satchels.js';
import {highball} from './runaway.js';
import {installTank,tripPort} from './flashPoint.js';
import {sendPass,stepPass,passReport} from './sortie.js';
import {craneAction,dockReport,dockStep} from './breaker.js';
import {southgate} from '../solid/southgate.js';
import {docks} from '../solid/docks.js';
import {radiantFires} from '../solid/tools.js';
import {radioShot,stepShots,shotStatus} from './longshot.js';
import {wireBlock,blockReport,blockHot} from './block.js';
import {boulevard,traffic,roadAction,roadStep,trafficStatus} from './traffic.js';
import {aircraft} from './airframe.js';
import {interceptor} from './redline.js';
import {flightDeck,radio,flightStep,telemetry,renew} from './flight.js';
import {railway,dispatch,railwayStep,railwayStatus,parkedFuel} from './railway.js';
import {pulse} from './vault.js';
import {district} from '../solid/city.js';
import {freightStatus} from './freight.js';
import {fall} from './skyhook.js';
import {magnet,held,moveLoad,tows} from './magnet.js';
import {openJob,jobStep,jobStatus,jobBusy} from './meridian.js';
import {cableStart,cableAction,cableStep,cableStatus,cableBusy} from './cables.js';
function start(w){
 cableStart(w);services(w);
 if(w.solver.site.line?.cars?.[2]){installTank(w);parkedFuel(w.solver);}
 const a=w.state;flightDeck(w);traffic(w);
 a.cars=w.solver.nodes.filter(n=>n.drive&&!n.stream);a.hands=new Map();a.shells=[];a.followers=[];
 armParking(w);
 a.hits=0;a.last=null;a.cab=false;a.packs=[];a.loosePack=false;
}
function action(w,e){
 const s=w.solver,before=s.total,start=s.bombs.length;
 dispatchAction(w,e);
 credit(s,e.owner,before);
 for(let i=start;i<s.bombs.length;i++)if(!s.bombs[i].owner)s.bombs[i].owner=e.owner;
}
function dispatchAction(w,e){
 // The room clock keeps running while the solver sleeps. Record their
 // offset so an arriving player sees people at the same point in a walk.
 if(w.state.parking&&Number.isFinite(e.tick))w.state.parking.offset=e.tick-w.tick;
 if(w.state.flockAt===undefined&&Number.isFinite(e.tick))w.state.streetOffset=e.tick-w.tick;
 if(e.tool===46)roadAction(w,e);
 else if(e.tool===45)placeFold(w.solver,e);
 else if(e.tool===4||e.tool===44)wire(w,e);
 else if(e.tool===43)highball(w,e,dispatch);
 else if(e.tool===42){
  const q=w.solver.site.line;
  if(!e.alt&&e.owner&&!q.phase&&!q.down)dispatch(w,{tool:13});
  tripPort(w,e);
 }
 else if(e.tool===41)sendPass(w,e);
 else if(e.tool>=36)craneAction(w,e);
 else if(e.tool>=30&&e.tool<=32)radioShot(w,e);
 else if(e.tool===29){
  if(e.alt&&e.owner&&!w.state.block&&w.solver.site.line.phase!==1)dispatch(w,{tool:13});
  wireBlock(w,e);
 }
 else if(e.tool===27)openJob(w,e);
 else if(e.tool===28||e.tool>=24&&e.tool<=26)cableAction(w,e);
 else if(e.tool>=20)roadAction(w,e);
 else if(e.tool>=16)radio(w,e);
 else if(e.tool===15)pulse(w,e);
 else if(e.tool===13||e.tool===14)dispatch(w,e);
 else if(e.tool>=10&&e.tool<=12)magnet(w,e);
 else w.solver.act(e);
}
function status(w){
 const a=w.state;
 const rig=a.rig,alarms=parkedStatus(w);
 return {hotelRange:w.solver.site.hotelRange,
  ...(w.solver.folds?.length?{folds:w.solver.folds}:{}),...(alarms?{alarms}:{}),...(a.flockAt!==undefined?{flockAt:a.flockAt,refugeAt:a.flockAt+(a.streetOffset||0)}:{}),...(a.outages?{outages:a.outages}:{}),...(w.solver.fires?.size?{burners:radiantFires(w.solver.fires)}:{}),...(a.sorties?{sorties:passReport(w)}:{}),derrick:dockReport(w),...(a.longshots?{guided:shotStatus(w)}:{}),...(a.block?{block:blockReport(w)}:{}),...(a.freight?{freight:freightStatus(w)}:{}),...(a.shells.length?{fall:fall(w),tows:tows(w)}:{}),...(a.job?{job:jobStatus(w)}:{}),...(rig.seq||rig.lines.length||rig.pins.size?{rig:cableStatus(w)}:{}),road:trafficStatus(w),bird:telemetry(w),cab:a.cab,rail:railwayStatus(w),hands:held(w),last:a.last,hits:a.hits};
}
function build({entrance}={}){const s=district(entrance);s.line=railway(s);s.heli=aircraft(s);s.motorcade=boulevard(s);s.interceptor=interceptor(s);s.dock=docks(s);southgate(s);return s.ready();}
function update(w){
 checkFolds(w.solver);
 disturbParking(w);
 if(w.state.flockAt===undefined)alarmFlock(w);
 if(w.state.services)trips(w);
 dockStep(w);moveLoad(w);railwayStep(w);flightStep(w);roadStep(w);
 if(w.state.longshots)stepShots(w);
 if(w.state.sorties)stepPass(w);
 if(w.state.rig.lines.length||w.state.rig.pins.size)cableStep(w);
 if(w.state.job)jobStep(w);
 if(w.state.packs.length)parcelStep(w);
 const a=w.state;
 if(!a.cab&&a.last?.name==='Yellow cab'&&a.last.site==='Meridian Hotel')a.cab=true;
}
export const aftershock={id:2,crewFlights:true,build,renew,lastAction:46,start,action,update,
 active:w=>!!(w.state.loosePack||w.state.sorties||w.state.crane&&(!w.state.crane.cut||w.tick-w.state.crane.cut<1200)||w.state.longshots||blockHot(w)||jobBusy(w)||cableBusy(w)||w.state.patrol?.moving||w.state.patrol?.rides.size||w.state.bird?.pilot||w.state.hands.size||w.state.followers.length||w.state.shells.length||w.solver.site.line.phase===1||w.solver.site.line.pipe&&!w.solver.site.line.pipe.done||w.solver.site.line.pull),status};
