import {xr} from './headset.js';
import {pad,touchLayout} from './pad.js';

// A single invitation per session. Let the opening round own its banner.
let finished=false, started=0, chip=null;
let breakSeed=-1,breakWave=-1,observed=-1;
const off='display:none;';
const piece=(style)=>spawn({style:'position:absolute;pointer-events:none;'+style});
function buildChip(speedrun){
 const body='background:#ff714e;border-radius:7px;';
 const icon=spawn({style:'position:relative;width:26px;height:19px;flex:none;',children:[
  piece('left:1px;top:2px;width:10px;height:17px;transform:rotate(15deg);'+body),
  piece('right:1px;top:2px;width:10px;height:17px;transform:rotate(-15deg);'+body),
  piece('left:2px;top:2px;width:22px;height:12px;'+body),
  piece('left:6px;top:5px;width:2px;height:7px;background:#151a21;'),
  piece('left:3.5px;top:7.5px;width:7px;height:2px;background:#151a21;'),
  piece('left:16px;top:9px;width:3px;height:3px;border-radius:50%;background:#151a21;box-shadow:3px -4px #151a21;')
 ]});
 const label=spawn({text:'Got a controller? Connect it to play.',style:'font:650 14px sans-serif;color:#fff8ee;white-space:nowrap;pointer-events:none;'});
 const top=speedrun?108:82;
 return spawn({style:'position:absolute;top:calc(env(safe-area-inset-top,0px) + '+top+'px);left:50%;pointer-events:none;z-index:25;display:flex;align-items:center;gap:10px;padding:9px 14px;background:#10151ced;border:1px solid #ffffff30;border-radius:6px;box-shadow:0 3px 10px #0004;animation:padInvite 2.35s ease-out both;transform:translateX(-50%);@keyframes padInvite{0%{opacity:0;transform:translate(-50%,-6px)}7%,85%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-4px)}}',children:[icon,label]});
}
// The user selected a VR launch. The room has loaded, so the goggles
// can now open on the street without another room change.
function headsetChip(){
 const glasses=spawn({style:'pointer-events:none;position:relative;width:22px;height:13px;flex:none;border:2px solid #ff986b;border-radius:4px;',children:[
  piece('bottom:-5px;left:5px;width:8px;height:7px;transform:rotate(45deg);background:#10151c;border-left:2px solid #ff986b;border-top:2px solid #ff986b;')
 ]});
 const hint=spawn({text:'Ready for VR. Use the goggles on the right.',style:'font:800 16px/1.23 sans-serif;color:#fff8ee;text-align:center;pointer-events:none;'});
 return spawn({style:'position:absolute;top:calc(env(safe-area-inset-top,0px) + 83px);left:50%;transform:translateX(-50%);width:max-content;max-width:82vw;z-index:25;pointer-events:none;display:flex;align-items:center;gap:12px;padding:11px 15px;background:#10151cf7;border:1px solid #ffffff38;border-bottom:2px solid #fa7135;border-radius:6px;box-shadow:0 3px 12px #0005;',children:[glasses,hint]});
}
export function controllerHint(s){
 if(finished)return;
 const play=s.admitted&&s.ready&&!s.lobby&&!s.entering&&!s.loading&&!s.syncing;
 if(!play&&!chip)return;
 if(typeof room!=='undefined'&&room.name?.endsWith('-vr')&&room.name.startsWith('.solo-')&&!s.speedrun&&!s.zombies&&!s.lesson){
  if(!play||xr.active||s.padPanel||s.help||s.armory||s.bindingOpen||s.hidden||s.playing||s.odMenu||chip&&Date.now()-started>=14000){
   if(chip)chip.style=off;
   finished=true;
  }else if(!chip){started=Date.now();chip=headsetChip();}
  return;
 }
 // Leave the space under the timing strip to splits as soon as play starts.
 const timed=s.speedrun&&(s.lastShot>=0||s.status?.demolition?.pct>0||s.speedrunComplete);
 if(!play||timed||pad.connected||pad.active||touchLayout()||canvas.width<560||canvas.height<340||s.padPanel||s.help||s.armory||s.bindingOpen||s.hidden||s.playing||s.odMenu||s.story||s.lesson?.sheet||s.zExit){
  if(chip)chip.style=off;
  finished=true;return;
 }
 if(s.zombies){
  // The nine-second break starts with the clear banner. Leave the
  // final countdown clear, including when a crew votes to skip the wait.
  const q=s.outbreak;
  if(q?.phase!=='break'&&!chip)return;
  if(q?.phase==='break'&&(breakSeed!==q.seed||breakWave!==q.wave||observed<0||q.time<observed)){
   breakSeed=q.seed;breakWave=q.wave;observed=q.time;
  }
  const left=q?.nextWave-q?.time;
  const narrow=(canvas.safeArea?.[2]??canvas.width)<1024||(canvas.safeArea?.[3]??canvas.height)<460;
  if(q?.phase!=='break'||narrow||s.zChartHeld||s.zMapTap||(q.guardPrize>0&&q.guardUntil>q.time)||
     q.time-observed<2.3||!(left<=6.4&&left>3)){
   if(chip){chip.style=off;finished=true;}
   return;
  }
  if(!chip&&left<5.4)return;
 }
 if(!chip){started=Date.now();chip=buildChip(s.speedrun);}
 else if(Date.now()-started>=2350){chip.style=off;finished=true;}
}
