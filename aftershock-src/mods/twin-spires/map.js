// TWIN SPIRES: a sample Aftershock map, made the way any player's map is made.
// It is one mod folder. It reads the city's own building kit and writes
// nothing outside itself. See maps.md at the world's root for the rules.
import {card} from './card.js';
import {Builder} from '../../solid/frame.js';
import {building} from '../../solid/buildings.js';
import {pen} from '../../solid/kit.js';
import {tree} from '../../solid/arbor.js';
import {lamp} from '../../solid/standards.js';
import {car,truck} from '../../solid/vehicle.js';
import {horizon} from '../../solid/distance.js';

// Materials are the city's numbers (solid/matter.js): 1 foundation, 2 soil,
// 3 turf, 4 asphalt, 16 aggregate, 21 paving, 22 road paint.
function ground(s){
 const d=pen();
 for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
  const x=16*i,z=16*j,road=i===-1||i===0;
  d(x,-1.87,z,x+16,-1.54,z+16,1);
  d(x,-1.54,z,x+16,-.269,z+16,2);
  d(x,-.269,z,x+16,-.087,z+16,16);
  if(road){
   // One avenue down the middle, x -6..6, the yard paved either side of it.
   d(x,-.087,z,x+16,0,z+16,4);
   const curb=i===-1?[x,x+10]:[x+6,x+16];
   d(curb[0],0,z,curb[1],.15,z+16,21);
  }else{
   const grass=(i===-4||i===3)&&(j===-4||j===3);
   d(x,-.087,z,x+16,.15,z+16,grass?3:21);
  }
  s.add('road',d.take(),null,0,{pinned:true}).paving=true;
 }
 // Lane marks down the avenue.
 for(let z=-62;z<62;z+=6)d(-.06,0,z,.06,.004,z+3,22);
 s.add('road',d.take(),null,0,{pinned:true});
}

function build(){
 const s=new Builder();
 s.playArea=[-64,-1.65,-64,64,79,64];
 ground(s);
 // building(site, name, x, z, bays x, bays z, bay width, storey height, storeys, style 0-3, seed)
 building(s,'North Spire',-22,-26,3,3,4,3.5,10,1,401);
 building(s,'South Spire',9,-26,3,3,4,3.5,8,2,402);
 building(s,'Dock Office',-26,12,4,2,4,3.3,4,3,403);
 building(s,'Pump House',12,14,2,2,4,3.6,2,0,404);
 for(const [x,z,k] of [[-8,-4,1],[8,-12,2],[-8,20,3],[8,28,4],[-8,-36,5],[8,-44,6]])lamp(s,x,z,x<0?1:3,true,'Lamp '+k);
 for(const [x,z,seed] of [[-56,-56,11],[-50,-58,12],[56,-55,13],[54,57,14],[-55,55,15],[-58,49,16]])tree(s,x,z,seed);
 car(s,-3,-6,0,33,true);
 car(s,3,10,2,34);
 truck(s,3,-30,2);
 s.far=horizon();
 return s.ready();
}

export const map={...card,build};
