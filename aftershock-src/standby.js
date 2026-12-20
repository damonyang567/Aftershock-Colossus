import {state as s} from './state.js';
// A part's program is made at the part's first thing, also of one that
// draws nothing yet, and a phone's browser makes them one behind another.
// A street stood built there for ten seconds, unseen, behind the programs
// of tools that nobody held. What a first sight does without waits in a
// space where nobody stands. Its program is made behind all that draws
// the street, and it comes once the street is seen and it has work.
export const aside=9;
const waiting=[];
// A single thing draws each of these effects for the entire district.
// Resize their coarse bounds once on a map change. Spatially partitioned
// draws (including moving fronds) use their own live bounds instead.
const citySpans=[];
let wide=false;
export function citySpan(t){citySpans.push(t);return t;}
export function standby(thing,works){waiting.push([thing,works]);return thing;}
export function called(){
 if(wide!==(s.game===102)){
  wide=s.game===102;
  for(const t of citySpans){
   t.size.x=wide?544:352;t.size.y=wide?288:184;t.size.z=wide?520:380;
  }
 }
 if(!waiting.length||!s.curtain.open)return;
 for(let i=waiting.length-1;i>=0;i--){
  const [thing,works]=waiting[i];
  if(works(thing)){thing.at.space=1;waiting.splice(i,1);}
 }
}
