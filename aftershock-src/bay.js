import {stepScenery} from './games/scenery.js';
import {state as s} from './state.js';
import {peninsulas} from './miami/farBay.js';
// What only Riptide draws stands only in Riptide. A program is made for
// each thing that stands, so a page that opens Meridian would make these
// seven ahead of its own first street.
const things=[
 {riptideSea:{count:0,anchor:0,hullX:0,hullZ:0,heading:0,level:-1.2,speed:0},at:[1,0,25,0],size:[2400,125,2400]},
 {riptideMist:{count:0},at:[1,0,103,-375],size:[640,190,620]},
 {riptideGulls:false,at:[1,0,18,20],size:[78,52,244]},
 {marinaBow:false,at:[1,0,0,0],size:[9,9,9]},
 {tideWave:{rows:0,seconds:0},at:[1,0,2,7],size:[140,24,220]},
 {tideFalls:{count:0,age:-1},at:[1,0,21,-91],size:[65,64,62]},
 {tideSpray:{count:0,seconds:0,broken:0},at:[1,0,16,4],size:[160,86,240]}
];
let coast=false;
export function step(dt){
 if(s.game===102&&!coast){
  spawn({miamiSea:{count:0,anchor:0,level:1.27},at:[1,0,24,0],size:[2450,160,2450]});
  spawn({miamiGulls:{count:0},at:[1,10,27,-27],size:[350,120,440]});
  // A pair of triangles carries the low-frequency colour of the ocean
  // into mirrored windows. Only the main lens draws individual waves.
  spawn({seaway:{coast:254,tile:254},at:[1,0,0,0],size:[2450,8,2450]});
  // The three mainland districts have separate bounds, so the
  // Atlantic stays open and only a bank in this lens is submitted.
  for(const [tile,at,size] of peninsulas)spawn({seaway:{coast:tile,tile},at:[1,...at],size});
  coast=true;
 }
 if(s.game===4)for(const q of things.splice(0))spawn(q);
 stepScenery(s.game,dt);
}
