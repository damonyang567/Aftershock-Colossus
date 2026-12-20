import {gameFor} from './entry.js';
// The files that draw one map alone: the marina and its tide, and the
// liner at sea. A page brings them as it comes to that map. No other
// page reads them, waits for their shaders or makes their programs.
// The first of each is the water the map stands in.
const sets={
 102:()=>[import('../miamiSea.js'),import('../miamiGulls.js')],
 4:()=>[
  import('../riptideSea.js'),import('../tideFalls.js'),import('../riptideMist.js'),
  import('../riptideGulls.js'),import('../marinaBow.js'),import('../tideWave.js'),
  import('../tideSpray.js')
 ],
 5:()=>[
  import('../odSea.js'),import('../odHull.js'),import('../odGlazing.js'),import('../odSmoke.js')
 ]
};
const names={
 102:['miamiSea','miamiGulls'],
 4:['riptideSea','tideFalls','riptideMist','riptideGulls','marinaBow','tideWave','tideSpray'],
 5:['odSea','odHull','odGlazing','odSmoke']
};
const loaded={};
const order={102:[0,1],4:[4,3,5,0,2,1,6],5:[1,0,2,3]};
let brought=0,water=null,active=0,manual=false;
function advance(map,dt){
 const tools=loaded[map];
 for(const i of order[map])for(const t of having(names[map][i]))tools[i].step(t,dt);
}
// Importing a renderer makes its program available. If the water has
// no scheduled step of its own, run this map's steps from the bay tool.
// Let one full tick elapse with the water present before taking over.
// With no pipeline readiness counters, wait until the complete set
// has entered the scene and its first water instance is present.
export const sceneryActive=map=>active===map;
export function stepScenery(map,dt){
 if(active&&active!==map){
  if(manual)advance(active,dt);
  active=0;manual=false;
 }
 if(!loaded[map])return;
 if(!manual){
  const name=names[map][0];
  for(const t of having(name)){
   if(!active){active=map;return;}
   if(t[name].count)return;
   manual=true;break;
  }
 }
 if(manual)advance(map,dt);
}
export function scenery(map){
 if(brought===map||!sets[map])return;
 brought=map;water=null;
 // Warm optional finishes alongside the hull. Its daylight pass is
 // complete even if these downloads stall or the device rejects them.
 if(map===5){
  import('../odTrim.js').catch(()=>{});
  import('../odWater.js').catch(()=>{});
 }
 const coming=sets[map](),missed=()=>{if(brought===map)brought=0;};
 coming[0].then(sea=>{if(brought===map)water=sea;},missed);
 Promise.all(coming).then(all=>{loaded[map]=all;},missed);
}
// A page that opens on such a map asks for them with its first lines.
if(typeof room!=="undefined"&&room.name)scenery(gameFor(room.name));
// Keep the loading view while the ship is still being assembled. The
// water can be ready several frames before the deck on a slow device.
export const afloat=map=>!sets[map]||brought===map&&!!water&&
 (canvas.drawn===undefined||!!water.pipeline.ran&&(map!==5||!!loaded[5]?.[1].artReady()));
