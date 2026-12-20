import {lengthInSun,castSpans} from './sunMaps.js';
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances=lengthInSun('standsAfar');
spawn({castStandsAfar:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=castSpans('standsAfar','districtCast');
