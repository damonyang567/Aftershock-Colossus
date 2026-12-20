import {Builder} from '../../solid/frame.js';
import {radiantFires} from '../../solid/tools.js';
import {card} from './card.js';
import {lots,terrain,finishGround} from './terrain.js';
import {colonialHouse} from './colonialHouse.js';
import {splitLevelHouse} from './splitLevelHouse.js';
import {tudorHouse} from './tudorHouse.js';
import {ranchHouse} from './ranchHouse.js';
import {capeCodHouse} from './capeCodHouse.js';
import {craftsmanHouse} from './craftsmanHouse.js';
import {cornerStation} from './cornerStation.js';
import {grandEstate} from './grandEstate.js';
import {substation} from './substation.js';
import {parkPlayground} from './parkPlayground.js';
import {firehouse} from './firehouse.js';
import {victorianHouse} from './victorianHouse.js';
import {modernHouse} from './modernHouse.js';
import {supermarket} from './supermarket.js';
import {bowlingDiner} from './bowlingDiner.js';
import {countryClub} from './countryClub.js';
import {mainStreet} from './mainStreet.js';
import {foliage} from './foliage.js';
import {vehicles} from './vehicles.js';
import {streetDetails,updateLines} from './streetDetails.js';
import {yardEdges} from './yardEdges.js';
import {hazards,stepHazards} from './hazards.js';
import {roadWear} from './roadWear.js';
import {roofProps} from './roofProps.js';
import {drivewayLife} from './drivewayLife.js';
import {specimenTrees} from './specimenTrees.js';
import {backyards} from './backyards.js';
import {createTraffic,stepTraffic} from './traffic.js';

const installed={colonialHouse,splitLevelHouse,tudorHouse,ranchHouse,capeCodHouse,craftsmanHouse,cornerStation,grandEstate,substation,parkPlayground,firehouse,victorianHouse,modernHouse,supermarket,bowlingDiner,countryClub,mainStreet,foliage,vehicles,streetDetails,yardEdges,roadWear,roofProps,drivewayLife,specimenTrees,backyards,hazards};
const copyDrive=d=>d&&{...d,origin:d.origin.slice()};

// The installed court has a fixed planting and parking plan. On a round
// reset reuse only the uncut drawings. Builder.add packs each drawing
// into the new site's own stock and calculates mass from its material
// book. No live Part, contact index or vehicle pose survives the round.
function sceneryPlan(s,start){
 const plan=[],finishes=s.finishes.slice();
 for(let i=start;i<s.nodes.length;i++){
  const n=s.nodes[i];
  if(n.table!==s.stock||n.frame||n.pinned)return;
  const entry={kind:n.kind,tag:n.tag,drive:copyDrive(n.drive),runs:n.peek().map(a=>a.slice())};
  if(n.coach)entry.coach={...n.coach};
  plan.push(entry);
 }
 return site=>{
  site.finishes=finishes.slice();
  for(const p of plan){
   const n=site.add(p.kind,p.runs,null,0,{tag:p.tag});
   if(p.drive)n.drive=copyDrive(p.drive);
   // Only the fixed model and its two builders survive a round.
   // The fitted panels use this round's own stock and damage state.
   if(p.coach)n.coach={...p.coach};
  }
 };
}

// The community loader and replay worker both need a synchronous build.
// Supply the named exports together here as their modules are installed.
// Houses receive (site, centreX, centreZ, penSide), scenery (site, lots).
export function sweetHollow(parts={}){
 const {colonialHouse,splitLevelHouse,tudorHouse,ranchHouse,capeCodHouse,craftsmanHouse,cornerStation,grandEstate,substation,parkPlayground,firehouse,victorianHouse,modernHouse,supermarket,bowlingDiner,countryClub,mainStreet,foliage,vehicles,streetDetails,yardEdges,roadWear,roofProps,drivewayLife,specimenTrees,backyards,hazards}=parts;
 let restore;
 function build(){
  const s=new Builder();
  // Sweet Hollow exceeds 262144 runs; reserve the final growth bucket once
  // to avoid seven incremental Stock resizes during startup.
  s.stock.resize(524288);
  s.playArea=[-110,-1.65,-75,118,48,92];
  // Build embedded-garage houses first so terrain fits turf cleanly around them,
  // then lay terrain, then ranchHouse so its backyard pool can recess the pinned ground.
  const pre=[colonialHouse,splitLevelHouse,tudorHouse,null];
  for(const {id,x,z,side} of lots)pre[id-1]?.(s,x,z,side);
  terrain(s);
  const lot4=lots.find(l=>l.id===4);
  if(lot4)ranchHouse?.(s,lot4.x,lot4.z,lot4.side);
  capeCodHouse?.(s,52,-24);
  craftsmanHouse?.(s,52,24);
  cornerStation?.(s,-54,-22);
  grandEstate?.(s,84,0);
  substation?.(s,-68,0);
  parkPlayground?.(s,0,-48);
  firehouse?.(s,-54,24);
  victorianHouse?.(s,-26,-48);
  modernHouse?.(s,0,48);
  supermarket?.(s,-26,58);
  bowlingDiner?.(s,26,58);
  countryClub?.(s,84,-48);
  if(restore)restore(s);
  else{
   const start=s.nodes.length;
   foliage?.(s,lots);
   vehicles?.(s,lots);
   streetDetails?.(s,lots);
   yardEdges?.(s,lots);
   roadWear?.(s,lots);
   roofProps?.(s,lots);
   drivewayLife?.(s,lots);
   specimenTrees?.(s,lots);
   if(parts===installed)restore=sceneryPlan(s,start);
  }
  backyards?.(s,lots);
  hazards?.(s,lots);
  mainStreet?.(s);
  finishGround(s);
  return s.ready();
 }
 return {
  ...card,
  materials:{61:{name:'Orange rim enamel',color:0xed601d,density:3100,resistance:1.46,failure:6.4,roughness:.28,fuel:0}},
  start:createTraffic,
  update:w=>{updateLines(w);stepTraffic(w);stepHazards(w);},
  active:()=>true,
  status:w=>w.solver.fires?.size?{burners:radiantFires(w.solver.fires)}:{},
  build
 };
}

export const map=sweetHollow(installed);
