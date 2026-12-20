import {localLevel} from './tideTable.js';
import {swell} from './groundSwell.js';

// A single scalar is shared with the existing camera pass. Positive
// values are metres below the surface. Negative is the drying interval.
let previous=0,last=-1,film=0,zone=-1;
export function waterLens(s,dt,t){
 const eye=s.streetLens?.at;
 if(!eye||s.game!==4||!s.ready||s.loading||s.syncing){
  previous=film=0;zone=-1;return 0;
 }
 const a=s.status?.tide?.age??-1;
 const h=localLevel(eye.x,eye.z,a);
 const depth=h-eye.y+(h===-1.2?swell(eye.x,eye.z,t):0);
 const reset=zone!==s.map||last!==s.flashReset;
 zone=s.map;last=s.flashReset;
 if(reset||s.marinaRide||s.playing||s.fly){
  film=0;previous=0;
 }else if(previous>.07&&depth<=0&&!(typeof me!=='undefined'&&me.reduceMotion))film=1;
 if(depth>.07||depth<=0)previous=depth;
 if(depth>0){film=0;return Math.fround(Math.min(12,depth));}
 film=Math.max(0,film-dt*.435);
 return Math.fround(-film);
}
