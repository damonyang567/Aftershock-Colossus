// COMMUNITY MAPS. A map is a mod folder: mods/<name>/card.js exports `card`
// ({ name, place, author, tagline, image?, thumbnail?, views, walkBounds? }),
// which is listed here, and mods/<name>/map.js exports `map` (the card, build
// and its rules), which is listed in communityGames.js. Import no map.js here:
// every page would hold every map's buildings, a megabyte and more of them.
// See maps.md. Nothing a map does reaches Meridian, Riptide or Capsize:
// it builds its own site in its own rooms, by the city's own kit.
//
// mine: maps made in this copy of the game. They show under MY MAPS in a
//   builder's room only (room.build), never to players of the published game.
// community: maps the owner approved. They show to everybody under
//   COMMUNITY MAPS. Approving a map is moving its line from mine to community.
//   The first public entry with featured:true also gets Home quick play.
// Each id is the map's for good: rooms are named by it. 100 and up.
import {card as twinSpires} from '../mods/twin-spires/card.js';
import {card as sweetHollow} from '../mods/sweet-hollow/card.js';
import {card as miami,miamiID} from '../miami/card.js';

export const mine=[
 {id:100,map:twinSpires}
];
export const community=[
 {id:101,map:sweetHollow,featured:true}
];

const all=[...community.map(q=>({...q,kind:'community'})),...mine.map(q=>({...q,kind:'mine'}))];
// Official districts share the numbered room format and navigation,
// but never appear on the mod shelf or load in its worker. This flag
// gates both the picker and direct links until the district is released.
export const miamiDestination={id:miamiID,map:miami,preview:false};
export const communityMap=id=>id===miamiID?miamiDestination:all.find(q=>q.id===id)||null;
// A private map plays in a builder's own rooms alone.
export const playable=id=>{
 const q=communityMap(id);
 if(!q)return false;
 return (!q.preview&&q.kind!=='mine')||(typeof room!=='undefined'&&!!room.build);
};
export const listed=()=>all.filter(q=>playable(q.id));
export const everyMap=()=>all;
