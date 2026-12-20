import {sign,hang} from './signFittings.js';
import {Builder} from './frame.js';
import {building} from './buildings.js';
import {street} from './street.js';
import {kingPost} from './standards.js';
import {pen} from './kit.js';
import {north} from './north.js';
import {studios} from './onair.js';
import {frontages} from './rowhouse.js';
import {exchange} from './exchange.js';
import {lyric} from './lyric.js';
import {steamworks} from './steamworks.js';
import {ferryQuarter} from './ferryQuarter.js';
import {eastArcade} from './eastArcade.js';
import {westLofts} from './westLofts.js';
import {streetLife} from './streetLife.js';
import {civicLibrary} from './civicLibrary.js';
import {harborMarket} from './harborMarket.js';
import {southBrownstones} from './southBrownstones.js';
import {meridianPlaza} from './meridianPlaza.js';
import {alleyLife} from './alleyLife.js';
import {storefrontDressing} from './storefrontDressing.js';
import {rooftopLife} from './rooftopLife.js';
import {clockTower} from './clockTower.js';
import {harborOverpass} from './harborOverpass.js';
import {subwayStation} from './subwayStation.js';
import {cityParkedFleet} from './cityParkedFleet.js';
import {meridianFirehouse} from './meridianFirehouse.js';
import {citySignage} from './citySignage.js';
import {horizon} from './distance.js';
import {conditions,environment} from './conditions.js';

// Only the fixed block has unique, repeatable plans. A custom entrance
// or material library must draw fresh openings and compute its own mass.
const floorPlans=new Map(),standard=conditions({});
export function district(entrance){
 const s=new Builder();
 // Meridian already crosses 262144 runs before the railway and docks.
 // Reserve the same final growth bucket once. Stock still grows for
 // larger plans and trims itself to the exact run count in the solver.
 s.stock.resize(524288);
 s.playArea=[-82,-1.65,-160,82,79,105];
 street(s,entrance);
 if(!entrance&&environment.book===standard)s.floorPlans=floorPlans;
 // The aiming grid keeps a part's ID. Record the hotel's contiguous
 // range here so a nearby tree or the bell cart cannot count as a hit.
 const hotelStart=s.nodes.length;
 building(s,'Meridian Hotel',-10.6,-21.05,4,3,4.2,3.46,6,0,17928);
 s.hotelRange=[hotelStart,s.nodes.length];
 building(s,'King Street',-25.6,-16.45,3,2,4,3.3,2,2,728);
 building(s,'Survey House',21.25,-20.45,3,3,4,3.5,5,1,79);
 building(s,'Freight Depot',21.24,9.36,3,3,4.2,3.91,2,3,687);
 const c=building(s,'Central Coffee',-7.412,9.14,3,2,4,3.3,2,2,748);
 // Signage on the north side of the block.
 const d=pen(4.588,.15,9.14,2);
 d(-.08,2.534,.142,12.07,3.043,.344,35);
 const title=sign(d,'CENTRAL COFFEE',6,2.62,.35,.052,41,1);
 for(let k=0;k<43;k++){
  const u=k*.28;
  for(let j=0;j<5;j++)d(u,2.474-j*.076,.204+j*.193,u+.28,2.562-j*.076,.404+j*.193,k%2?39:38);
  d(u,1.976,1.151,u+.28,2.192,1.211,k%2?39:38);
 }
 hang(s,d.send(s,'awning',c,0,2),2,title);
 building(s,'Linen Mill',-25.57,9.26,3,3,4.2,3.85,3,3,701);
 frontages(s);s.floorPlans=null;
 const station=north(s);kingPost(s);
 studios(s,station);
 exchange(s);
 lyric(s);steamworks(s);ferryQuarter(s);
 eastArcade(s);westLofts(s);civicLibrary(s);harborMarket(s);southBrownstones(s);meridianPlaza(s);alleyLife(s);storefrontDressing(s);rooftopLife(s);clockTower(s);harborOverpass(s);subwayStation(s);meridianFirehouse(s);citySignage(s);cityParkedFleet(s);
 // The avenue pass moves the old quay and crash beams out of the crossings.
 s.far=horizon(false,true);
 streetLife(s);
 return s.ready();
}
