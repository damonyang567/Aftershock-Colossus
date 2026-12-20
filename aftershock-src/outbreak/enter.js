import {zombiesFor} from '../games/entry.js';
// Zombies is half of this game's code, five and a half megabytes. A page that
// comes to a Zombies room brings it and waits for it behind the curtain
// (looks.js). Every other page goes without, and Safari holds some 85 MB less.
// What a normal round shares with Zombies lies in files of its own (cover.js,
// camera/walking.js, the sounds). Nothing but this file names inside.js.
// Two things bring it all back into every page: a line elsewhere that imports
// a file of inside.js, and a drawn file (one with a schema) that also runs
// something of its own, an on('frame') say. Such lines go in a file that
// inside.js imports, as combat/knifeHand.js is.
let inside=null,coming=null;
export const zombies=()=>inside;
export function enterZombies(){
 coming??=import('./inside.js').then(all=>{inside=all;},()=>{coming=null;});
}
// A page that opens on such a room asks with its first lines.
if(typeof room!=='undefined'&&room.name&&zombiesFor(room.name))enterZombies();
