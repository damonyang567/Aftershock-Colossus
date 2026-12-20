// Only navigation, the two image sizes and the shoreline travel with Home.
// Construction and all of the blueprints live on Miami's own worker.
import {reclaimed} from './shore.js';
export const miamiID=102,lowTide=-.84,lowerLimit=-3.8,upperLimit=116;
// The hotel has a single valet stand on the seaward curb. Keep the
// marked bay and the invitation to drive on the same coordinates.
export const valetX=48.3875,valetZ=3.825;
export const card={
 name:'MIAMI',place:'BEACH',
 image:'cdn/value.afd975d2207957466ad6bc250bb6a2af50ca492aa6e95a5e0e484ce79d948e69.webp',
 thumbnail:'cdn/value.791dfded5b06fe0a92ecfb9b5f685258182106eb1ef42f08d0b9b774b6d900b1.webp',
 walkBounds:[-397,-392,277,365],
 // The panorama key can widen the view from the beach to the port.
 // This is a second playable flight, outside the regular landmark cycle.
 wideAtlantic:[72,58,143,.433,-.308,'Biscayne Panorama'],
 views:[
  [45.71,.03,12.86,.207,.12,'Ocean Drive'],
  [43,.03,-102,-3.1124,.8733,'The Sail Club'],
  [36.55,43.38,-63.24,-1.28,-.197,'Sky Pool',false],
  [32.5,.18,-1,2.2622,-.098,'Solana Lobby'],
  [83,.18,34,1.01,.14,'South Beach'],
  [-59.64,.18,52.35,.968,.096,'Biscayne Marina'],
  [-52,.03,16,1.317,.166,'The Causeway'],
  [-92,.03,74,2.156,.324,'Port Miami'],
  [11,.03,21,.4,.1865,'Collins Avenue'],
  [-148,.03,16,.945,.423,'Bayfront Park'],
  [-42,.03,-192,-.61,.119,'The Keys'],
  [88.5,33.5,87.5,.505,-.101,'The Atlantic'],
  [32.67,43.38,-70.82,-1.8247,-.195,'Sail Club Jazz Bar',false],
  [-257,28,93, .584,.016,'Brickell • Financial District'],
  [-293.37,.03,44, .117,.311,'Brickell Avenue'],
  [-331.27,.03,-62, .037,.047,'Wynwood Arts District'],
  [46,.03,-263,-.19,.087,'Surfside'],
  [-28,.03,324,.228,.065,'Coconut Grove'],
  [104,9.52,249,-1.44,-.07,'Key Biscayne'],
  [201,.03,304,-.343,.173,'Crandon Boulevard'],
  [-232,86,159,.473,-.387,'The Magic City'],
  [-261.675,10.21,-151.33,-0.557584,-0.128179,'Sunrise Causeway']
 ]
};
// The free water surface is a little below the promenade. A swimmer can
// jump back onto a dock. Under a street, the groundwater stays below bedrock.
export function tide(x,y,z,resort){
 if(y>=41.94&&y<46&&Math.abs(x-44)<8.3&&Math.abs(z+65.8)<1.96&&
    !resort?.broken&&(resort?.level??1.27)>0)return 41.95+(resort?.level??1.27);
 // Match the islands in land.js. A bridge extends over the water, so
 // a swimmer can still pass beneath it after its deck comes apart.
 if(z>=-166&&z<=146&&x>=-54){
  if(x<=85)return -Infinity;
  if(x<97){
   // The waterfront is built in two metre strips. The tenth tread
   // is the first under the waterline, 80 cm shoreward of the lip.
   const strip=2*Math.floor(z*.5)+1;
   if(x<91.2+2.8*Math.sin(strip*.069)+1.63*Math.sin(strip*.121))return -Infinity;
  }
 }
 if(z>=-126&&z<=126&&x>=-128&&x<=-94)return -Infinity;
 if(z>=-166&&z<=148&&x>=-246&&x<=-164)return -Infinity;
 if(z>=-222&&z<=-186&&x>=-138&&x<=76&&Math.abs((x+121)-45*Math.round((x+121)/45))<=17)return -Infinity;
 if(reclaimed(x,z))return -Infinity;
 return lowTide;
}
