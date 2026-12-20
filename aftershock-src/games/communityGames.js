// The community maps as the city's thread plays them (kilns/maps.js): their
// buildings and their rules. The list of them, with each one's card, is
// community.js; a map has one line there and one here, by the same id.
import {map as twinSpires} from '../mods/twin-spires/map.js';
import {map as sweetHollow} from '../mods/sweet-hollow/map.js';
import {everyMap} from './community.js';
import {asGame} from './districtGame.js';

const maps={
 100:twinSpires,
 101:sweetHollow
};

export const communityGames=everyMap().map(q=>asGame({id:q.id,map:maps[q.id]}));
