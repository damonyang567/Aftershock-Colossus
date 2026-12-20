import {wardrobe} from './games/tailor.js';
import {plumage} from './games/plumage.js';
import {models} from './games/stock.js';
import {clastStrips,spallStrips} from './solid/strips.js';
// The worker of shapes.js. It makes each table once and is ended, so a
// page that stands open has the tables of the moment it was opened.
for(const [name,make] of [['clasts',clastStrips],['spalls',spallStrips],['people',wardrobe],['passersby',()=>wardrobe(true)],['birds',plumage],['flyers',models]]){
 const words=make();
 postMessage({name,words},[words.buffer]);
}
