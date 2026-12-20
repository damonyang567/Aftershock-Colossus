// Four waterfront neighbourhoods. The same rectangles drive the dry
// surface, the street cuts and the test for immersion in the bay.
import {districts} from './shore.js';
import {parcels} from './plan.js';

export const streets=[
 [[-368,-331,-292],[-190,-132,-42,16,74,138]],
 [[-235,-197,-122,-60,-28,11,46,76],[-356,-292]],
 [[-292,-235,-197,-122,-60,-28,11,44],[250,312]],
 [[145,202,249],[250,312]]
];
const lanes=roads=>roads.map(p=>[p-5,p+5]);
export const newIslands=districts.map((v,i)=>[...v,...streets[i].map(lanes),'Metro']);
export const metro=[],squares=[];
const warm=[12,34,28,34,12,27,34,51],sea=[35,46,35,29,46,35,29,47];
const districtsOf=[
 ['BRICKELL','WYNN','CANVAS','AXIS','BRIO','HEX','ARC','STUDIO','WEST','PARK','CENTRAL','FORM','DELTA','FLUX'],
 ['SURF','OASIS','AZURE','REEF','SHORE','DEL MAR','BREEZE','PALM','LIDO','WAVE','PEARL'],
 ['GROVE','OLIVE','BARRO','MANGO','ROSA','RIVA','COCO','PALMA','GARDEN','DUNE','PATIO'],
 ['KEY','SALT','KITE','TIDE','WIND','SHELL','HAVEN','COVE','BLUE','ISLE']
];
const suffix=['HOUSE','LOFTS','COURT','SUITES','PLACE','HOTEL','POINT','HALL','TOWER','CLUB','BAY','PARK','LANE','YARD','PORT','INN'];
// Deliberately compose the heights down each street, with low shoulders
// and voids for light and views across the canals. Zeroes are civic lots.
function block(zone,cols,rows,heights){
 const words=districtsOf[zone];
 for(let j=0;j<rows.length;j++)for(let k=0;k<cols.length;k++){
  const [x,normal]=cols[k],z=rows[j],floors=heights[j][k],idx=j*cols.length+k;
  // Shop fronts on both sides of the art walk and along the Key causeway.
  const side=zone===0&&j<6&&(k===1||k===2)?(k===1?1:3):
    zone===3&&k===4&&j===1?3:zone===3&&k===1&&j===2?1:normal;
  const key=(zone+1)*8191+idx*5839;
  if(!floors){squares.push({zone,x,z,side,key});continue;}
  const id=parcels.length+metro.length+1;
  const style=floors>15?['fin','rib','fin','shade'][idx%4]:
    zone===0&&j<5?['loft','studio','studio','loft','court'][idx%5]:
    zone===2?['court','grove','studio','court','shade','grove','grove'][idx%7]:
    zone===3?['reef','shade','grove','reef','fin'][idx%5]:
    ['shade','fin','reef','rib','grove','shade'][idx%6];
  const use=floors>=12?['office','suite','suite','office','gallery'][key%5]:
    ['suite','cafe','record','gallery','bar','studio','cafe','suite','suite'][key%9];
  const paint=style==='loft'?8:style==='studio'?[27,34,28,35,12,51][idx%6]:
    style==='fin'?34:style==='grove'?[28,12,34,27][key%4]:warm[(idx+zone*3+j)%8];
  const canopy=style==='studio'?[38,62,55,35,27][key%5]:sea[(idx+2*j+3*zone)%8];
  let name=words[(j*3+k)%words.length]+' '+suffix[(j*7+k*6)%16];
  if(zone===0&&x===-311&&z===-88)name='MUSE CAFE';
  if(metro.some(p=>p.name===name)||parcels.some(p=>p.name===name))name+=' SOUTH';
  const a=[8.4,8.7,8.85,8.55,8.95][(k*3+j)%5],b=[7.2,7.325,7.55,7.1,7.75][(k*2+j*3)%5];
  // Give each of the six high points of Brickell a different silhouette.
  const tower=zone===0&&floors>16?({26:0,24:1,21:2,20:3,19:4,17:5})[floors]:(j*3+k+zone*2+floors)%6;
  metro.push({id,name,x,z,side,floors,style,use,paint,canopy,a,b,zone,key,idx,tower});
 }
}
block(0,[[-384,1],[-350,3],[-311,1],[-277.5,3]],
 [-210,-171,-151,-112,-88,-63,-24,-3,35,55,94,118,158,181],[
 [2,3,4,3],[3,0,2,5],[4,2,0,3],[2,3,5,0],[3,6,3,4],[0,5,7,4],
 [7,14,19,8],[10,21,26,6],[12,24,17,10],[5,16,9,0],[8,20,13,5],
 [4,11,8,6],[3,0,6,4],[2,3,0,4]
]);
block(1,[[-251,1],[-216,3],[-178,3],[-142,1],[-104,3],[-77,1],[-44,3],[-8,1],[28,1],[61,3],[90,3]],
 [-375,-336,-313,-271],[
 [4,5,0,3,5,0,4,3,6,3,4],[3,4,7,5,0,4,6,2,4,7,12],
 [0,4,6,4,5,8,0,5,4,10,15],[3,7,4,5,0,3,7,4,11,0,5]
]);
block(2,[[-271,3],[-252,1],[-215,1],[-178,3],[-140,1],[-104,3],[-77,1],[-44,1],[-9,1],[28,3],[60,3]],
 [231,270,292,333,354],[
 [4,0,6,5,3,0,3,4,5,8,4],[2,3,5,0,4,3,2,0,4,7,5],
 [4,3,0,5,2,4,0,3,6,4,6],[0,4,3,3,4,2,4,5,0,3,4],
 [2,3,2,0,3,4,3,0,4,6,0]
]);
block(3,[[127,1],[162,3],[183,1],[217,3],[235,1],[264,3]],
 [228,270,292,333,354],[
 [6,9,0,4,8,4],[8,12,6,5,0,7],[5,0,10,14,6,4],[4,6,4,0,5,8],[0,4,3,5,4,0]
]);

// Start and end at the actual quay edges. The turn rotates the decking,
// the four independent bearings and the rails, as well as the road.
export const links=[
 ...[-42,16,74].map((z,i)=>[['Flagler','Brickell','River'][i],-257.5,z,23,10]),
 ['Coral Way',-292,206,16,10,1],
 ['Northwest',-235,-207.5,83,10,1],['Museum',-197,-207.5,83,10,1],
 ['Surfside',46,-235.5,27,7.95,1],
 ['Metrorail',-235,181,66,10,1],['Bayshore',-197,181,66,10,1],
 ['Collins South',11,180,68,10,1],['Ocean South',44,180,68,10,1],
 ['Rickenbacker',93,250,36,10],['Crandon',93,312,36,10]
];
