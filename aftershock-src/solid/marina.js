import {tender} from './marinaTender.js';
import {sails} from './marinaSails.js';
import {beacon} from './marinaBeacon.js';
import {docks} from './marinaDocks.js';
import {yachts} from './marinaYachts.js';
export function marina(s){
 docks(s);
 yachts(s);
 beacon(s);
 sails(s);
 tender(s);
}
