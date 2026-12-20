// Miami is built in its own district worker. The home page only needs card.js.
import {Builder} from '../solid/frame.js';
import {immerse} from '../games/immersion.js';
import {armParking,disturbParking,parkedStatus} from '../games/parked.js';
import {card,tide} from './card.js';
import {parcels} from './plan.js';
import {playArea} from './shore.js';
import {extendMetro} from './metro.js';
import {terrain,extendCoast} from './land.js';
import {bearings} from './structure.js';
import {facade,entrance} from './facades.js';
import {furnish} from './interiors.js';
import {skyPool,cascade,poolStatus} from './pool.js';

import {roof} from './roofs.js';
import {beach} from './beach.js';
import {port} from './port.js';
import {marina} from './marina.js';
import {palms} from './palms.js';
import {horizon} from './horizon.js';
import {streets} from './streets.js';
import {wheel} from './wheel.js';
import {traffic} from './traffic.js';
import {riverwalk} from './river.js';
import {palmPieces,sprayCut} from './foliage.js';
function build(){
 const s=new Builder();
 s.sprayCut=sprayCut;
 s.fracturePieces=palmPieces;
 s.stock.resize(1114112);
 s.playArea=playArea.slice();
 s.waterBounds=[-401,-396,281,370];
 s.far=[];
 terrain(s);
 const wings=[];
 for(const p of parcels){
  const f=bearings(s,p);
  for(let i=0;i<f.floors;i++){
   facade(s,f,i);
   furnish(s,f,i);
  }
  entrance(s,f);
  roof(s,f);
  if(f.style==='sail')wings.push(f);
 }
 skyPool(s,wings);
 beach(s);
 port(s);
 marina(s);
 palms(s);
 streets(s);
 wheel(s);
 traffic(s);
 extendCoast(s);
 extendMetro(s);
 riverwalk(s);
 horizon(s);
 return s.ready();
}
function update(w){
 cascade(w);
 disturbParking(w);
 const moves=w.solver.moves;
 if(!moves.awake)return;
 const v=w.solver.site.pool.vessel.vessel;
 for(const b of moves.bodies.values()){
  if(b.sleep||b.y-b.radius>43.3)continue;
  const surface=tide(b.x,b.y,b.z,v);
  if(surface>b.y-b.radius){
   immerse(b,surface,40,2);
   if(b.sleep)moves.awake--;
  }
 }
}
// Sun-bleached coral, verdigris, buff oolite and pale coquina.
// The palette is confined to this district, including all debris.
export const map={
 ...card,build,floor:-3.81,
 materials:{
  1:{color:0xc7b894},2:{color:0xb19c79},3:{color:0x69844a},4:{color:0x494b4d,roughness:.73},6:{color:0xbfbbae},
  10:{color:0x86b5c2},12:{color:0xffefcf},14:{color:0x547139},16:{color:0xb8a47c},
  21:{color:0xc9bfac},27:{color:0xf2967c},28:{color:0xeee2c9},33:{color:0x24938e},
  34:{color:0xf2f0e7},35:{color:0x156160},38:{color:0xe34637},39:{color:0xfff6de},
  41:{color:0xfff4df},42:{color:0x274d2e},44:{color:0xe6d5ac},46:{color:0x3d7d80},
  47:{color:0x397382},51:{color:0x89cfbd},52:{color:0xff543d},53:{color:0x76ffdf},
  55:{color:0xc29861},58:{color:0x8b9d46},62:{color:0x35c1bc},63:{color:0x96c9de}
 },
 start(w){w.solver.chips.wide=2;armParking(w);},
 update,
 // A final sheet can still be aloft after the last physical drop settles.
 active(w){return !!w.solver.site.pool.fall;},
 status(w){
  const alarms=parkedStatus(w);
  return {resort:poolStatus(w),...(alarms?{alarms}:{})};
 }
};
